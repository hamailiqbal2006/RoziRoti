-- Correct precedence: cast the JSON value, not the key.
create or replace function rr_private.action(op text,v jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); actor public.profiles; attachments text[]; r public.service_requests; q public.quotations; b public.bookings; w public.worker_profiles; c public.conversations;
 id uuid; cid uuid; target uuid; next_status text; categories text[]; areas text[]; txt text;
begin
 if u is null then raise exception 'Authentication required'; end if;
 select * into actor from public.profiles where profiles.id=u;
 if not found or actor.suspended then raise exception 'Active account required'; end if;
 if op='profile' then
  if v?'avatarUrl' and coalesce(v->>'avatarUrl','')<>'' and not rr_private.owns_media('rr-worker-media',v->>'avatarUrl') then raise exception 'Invalid avatar upload'; end if;
  update public.profiles set full_name=coalesce(nullif(trim(v->>'fullName'),''),full_name),
   phone=case when v?'phone' then left(v->>'phone',40) else phone end,
   city_id=coalesce(v->>'cityId',city_id),area_id=coalesce(v->>'areaId',area_id),
   avatar_url=case when v?'avatarUrl' then nullif(v->>'avatarUrl','') else avatar_url end,updated_at=now() where profiles.id=u;
  return '{}'::jsonb;
 elsif op='worker' then
  if actor.role<>'worker' then raise exception 'Worker account required'; end if;
  select * into w from public.worker_profiles where user_id=u for update;
  if not found then
   insert into public.worker_profiles(user_id,profession,city_id,available) values(u,coalesce(v->>'profession','Skilled professional'),coalesce(v->>'cityId',actor.city_id),false) returning * into w;
  end if;
  if v?'portfolio' then
   if jsonb_typeof(v->'portfolio')<>'array' or jsonb_array_length(v->'portfolio')>8 or octet_length((v->'portfolio')::text)>16000 then raise exception 'Invalid portfolio'; end if;
   if exists(select 1 from jsonb_array_elements(v->'portfolio') item where coalesce(item->>'imageUrl','')<>'' and not rr_private.owns_media('rr-worker-media',item->>'imageUrl')) then raise exception 'Invalid portfolio image'; end if;
  end if;
  update public.worker_profiles set profession=coalesce(v->>'profession',profession),
   bio=coalesce(v->>'bio',bio),years_experience=coalesce((v->>'yearsExperience')::int,years_experience),
   skills=case when v?'skills' then array(select jsonb_array_elements_text(v->'skills')) else skills end,
   city_id=coalesce(v->>'cityId',city_id),available=coalesce((v->>'available')::boolean,available),
   pricing_note=coalesce(v->>'pricingNote',pricing_note),starting_price_pkr=case when v?'startingPricePkr' then (v->>'startingPricePkr')::int else starting_price_pkr end,
   portfolio=coalesce(v->'portfolio',portfolio),updated_at=now() where user_id=u;
  if v?'categorySlugs' then
   categories:=array(select distinct jsonb_array_elements_text(v->'categorySlugs'));
   if cardinality(categories)=0 or exists(select 1 from unnest(categories) s where not exists(select 1 from public.service_categories k where k.slug=s and k.active)) then raise exception 'Select valid service categories'; end if;
   delete from public.worker_services where worker_id=u;
   insert into public.worker_services select u,unnest(categories);
  end if;
  if v?'serviceAreaIds' then
   areas:=array(select distinct jsonb_array_elements_text(v->'serviceAreaIds'));
   if cardinality(areas)=0 or cardinality(areas)>50 then raise exception 'Select service areas'; end if;
   delete from public.service_areas where worker_id=u;
   insert into public.service_areas select u,unnest(areas);
  end if;
  if not exists(select 1 from public.worker_profiles wp join rr_private.service_locations loc on loc.city_id=wp.city_id where wp.user_id=u)
   or exists(select 1 from public.service_areas a join public.worker_profiles wp on wp.user_id=a.worker_id where a.worker_id=u and not exists(select 1 from rr_private.service_locations loc where loc.area_id=a.area_id and loc.city_id=wp.city_id)) then raise exception 'Service areas must belong to the selected city'; end if;
  update public.worker_profiles set published=(exists(select 1 from public.worker_services where worker_id=u) and exists(select 1 from public.service_areas where worker_id=u)) where user_id=u;
  return '{}'::jsonb;
 elsif op='request' then
  target:=(v->>'workerId')::uuid;
  if actor.role<>'customer' or target=u then raise exception 'Customer account required'; end if;
  if not rr_private.public_worker(target) or not exists(select 1 from public.worker_profiles wp where wp.user_id=target and wp.available and wp.city_id=v->>'cityId') then raise exception 'Professional is not available in this city'; end if;
  if not exists(select 1 from public.worker_services s join public.service_categories k on k.slug=s.category_slug where s.worker_id=target and s.category_slug=v->>'categorySlug' and k.active) or not exists(select 1 from public.service_areas a where a.worker_id=target and a.area_id=v->>'areaId') then raise exception 'Service is outside the professional service area'; end if;
  if (v->>'preferredDate')::date < current_date then raise exception 'Choose a future date'; end if;
  attachments:=array(select jsonb_array_elements_text(coalesce(v->'attachmentUrls','[]'::jsonb)));
  if cardinality(attachments)>3 or exists(select 1 from unnest(attachments) a where not rr_private.owns_media('rr-private-media',a)) then raise exception 'Invalid request attachments'; end if;
  insert into public.service_requests(customer_id,worker_id,category_slug,title,description,city_id,area_id,private_address,preferred_date,preferred_window,attachment_urls)
  values(u,target,v->>'categorySlug',trim(v->>'title'),trim(v->>'description'),v->>'cityId',v->>'areaId',trim(v->>'privateAddress'),(v->>'preferredDate')::date,v->>'preferredWindow',attachments) returning * into r;
  insert into public.bookings(request_id,customer_id,worker_id,category_slug,title,city_id,area_id,private_address,scheduled_date,scheduled_window,events)
  values(r.id,u,target,r.category_slug,r.title,r.city_id,r.area_id,r.private_address,r.preferred_date,r.preferred_window,jsonb_build_array(rr_private.event('Requested',u,actor.role,'Service request submitted.'))) returning * into b;
  cid:=rr_private.open_conversation(u,target,b.id,r.id);
  insert into public.messages(conversation_id,sender_id,body,read_by) values(cid,u,left('New request: '||r.title,2000),array[u]);
  update public.conversations set last_message_at=now() where conversations.id=cid;
  return jsonb_build_object('requestId',r.id,'bookingId',b.id,'conversationId',cid);
 elsif op='quote' then
  select * into r from public.service_requests where service_requests.id=(v->>'requestId')::uuid for update;
  if not found or r.worker_id<>u or actor.role<>'worker' or r.status not in ('Requested','Quoted') then raise exception 'Request not open for your quotation'; end if;
  update public.quotations set status='Declined' where request_id=r.id and status='Pending';
  insert into public.quotations(request_id,worker_id,amount_pkr,estimated_duration,note) values(r.id,u,(v->>'amountPkr')::int,trim(v->>'estimatedDuration'),coalesce(trim(v->>'note'),'')) returning * into q;
  update public.service_requests set status='Quoted' where service_requests.id=r.id;
  update public.bookings set status='Quoted',updated_at=now(),events=events||jsonb_build_array(rr_private.event('Quoted',u,actor.role,'Quotation sent.')) where request_id=r.id;
  return jsonb_build_object('id',q.id);
 elsif op in ('accept_quote','decline_quote') then
  select * into q from public.quotations where quotations.id=(v->>'quotationId')::uuid;
  if not found then raise exception 'Quotation not found'; end if;
  select * into r from public.service_requests where service_requests.id=q.request_id for update;
  select * into q from public.quotations where quotations.id=q.id for update;
  if r.customer_id<>u or actor.role<>'customer' or r.status not in ('Requested','Quoted') or q.status<>'Pending' then raise exception 'Quotation is not pending for your request'; end if;
  if op='decline_quote' then
   update public.quotations set status='Declined' where quotations.id=q.id;
   update public.service_requests set status='Requested' where service_requests.id=r.id;
   update public.bookings set status='Requested',updated_at=now(),events=events||jsonb_build_array(rr_private.event('Requested',u,actor.role,'Quotation declined.')) where request_id=r.id;
   return '{}'::jsonb;
  end if;
  update public.quotations set status=case when quotations.id=q.id then 'Accepted' else 'Declined' end where request_id=r.id;
  update public.service_requests set status='Confirmed' where service_requests.id=r.id;
  update public.bookings set status='Confirmed',quotation_id=q.id,agreed_amount_pkr=q.amount_pkr,updated_at=now(),events=events||jsonb_build_array(rr_private.event('Confirmed',u,actor.role,'Quotation accepted.')) where request_id=r.id returning * into b;
  return jsonb_build_object('id',b.id);
 elsif op in ('transition','decline_request') then
  if op='decline_request' then
   select * into r from public.service_requests where service_requests.id=(v->>'requestId')::uuid for update;
   if not found or r.worker_id<>u or r.status not in ('Requested','Quoted') then raise exception 'Cannot decline this request'; end if;
   select * into b from public.bookings where request_id=r.id for update;
   next_status:='Cancelled';
  else
   select * into b from public.bookings where bookings.id=(v->>'bookingId')::uuid;
   if not found then raise exception 'Booking not found'; end if;
   select * into r from public.service_requests where service_requests.id=b.request_id for update;
   select * into b from public.bookings where bookings.id=b.id for update;
   next_status:=v->>'nextStatus';
  end if;
  if not found or u not in (b.customer_id,b.worker_id) then raise exception 'Booking access denied'; end if;
  if not ((next_status='In progress' and b.status='Confirmed' and u=b.worker_id) or
          (next_status='Completed' and b.status='In progress' and u in (b.customer_id,b.worker_id)) or
          (next_status='Cancelled' and b.status not in ('Completed','Cancelled'))) then raise exception 'Invalid status transition'; end if;
  update public.bookings set status=next_status,updated_at=now(),events=events||jsonb_build_array(rr_private.event(next_status,u,actor.role,coalesce(v->>'note',next_status))) where bookings.id=b.id;
  update public.service_requests set status=next_status where service_requests.id=b.request_id;
  if next_status='Cancelled' then update public.quotations set status='Declined' where request_id=b.request_id and status='Pending'; end if;
  return jsonb_build_object('id',b.id);
 elsif op='conversation' then
  target:=(v->>'workerId')::uuid;
  if actor.role<>'customer' or target=u or not rr_private.public_worker(target) then raise exception 'Invalid professional'; end if;
  cid:=rr_private.open_conversation(u,target);
  return jsonb_build_object('id',cid);
 elsif op in ('message','read','block') then
  cid:=(v->>'conversationId')::uuid;
  if not rr_private.participant(cid) then raise exception 'Conversation access denied'; end if;
  select * into c from public.conversations where conversations.id=cid for update;
  if op='message' then
   if cardinality(c.blocked_by)>0 then raise exception 'Conversation blocked'; end if;
   if coalesce(v->>'attachmentUrl','')<>'' and not rr_private.owns_media('rr-private-media',v->>'attachmentUrl') then raise exception 'Invalid message attachment'; end if;
   txt:=trim(coalesce(v->>'body',''));
   if txt='' and coalesce(v->>'attachmentUrl','')='' then raise exception 'Message cannot be empty'; end if;
   insert into public.messages(conversation_id,sender_id,body,read_by,attachment_url) values(cid,u,coalesce(nullif(txt,''),'Shared an image attachment.'),array[u],nullif(v->>'attachmentUrl','')) returning messages.id into id;
   update public.conversations set last_message_at=now() where conversations.id=cid;
   return jsonb_build_object('id',id);
  elsif op='read' then update public.messages set read_by=array_append(read_by,u) where conversation_id=cid and not u=any(read_by);
  else update public.conversations set blocked_by=case when u=any(blocked_by) then array_remove(blocked_by,u) else array_append(blocked_by,u) end where conversations.id=cid;
  end if;
  return '{}'::jsonb;
 elsif op='review' then
  select * into b from public.bookings where bookings.id=(v->>'bookingId')::uuid for update;
  if not found or b.customer_id<>u or b.status<>'Completed' then raise exception 'Completed customer booking required'; end if;
  insert into public.reviews(booking_id,customer_id,worker_id,rating,comment) values(b.id,u,b.worker_id,(v->>'rating')::int,trim(v->>'comment')) returning reviews.id into id;
  return jsonb_build_object('id',id);
 elsif op='report' then
  target:=(v->>'targetUserId')::uuid; cid:=(v->>'conversationId')::uuid;
  if target=u or (cid is not null and (not rr_private.participant(cid) or not exists(select 1 from public.conversation_participants cp where cp.conversation_id=cid and cp.user_id=target))) then raise exception 'Invalid report target'; end if;
  insert into public.reports(reporter_id,target_user_id,conversation_id,reason,details) values(u,target,cid,trim(v->>'reason'),coalesce(v->>'details','')) returning reports.id into id;
  return jsonb_build_object('id',id);
 elsif left(op,6)='admin_' then
  if actor.role<>'admin' then raise exception 'Administrator access required'; end if;
  case op
   when 'admin_verify' then update public.worker_profiles set verification_status=v->>'status',updated_at=now() where user_id=(v->>'workerId')::uuid;
   when 'admin_suspend' then update public.profiles set suspended=(v->>'suspended')::boolean,updated_at=now() where profiles.id=(v->>'userId')::uuid and role<>'admin';
   when 'admin_category' then update public.service_categories set active=(v->>'active')::boolean where service_categories.id=v->>'categoryId';
   when 'admin_add_category' then
    txt:=trim(v->>'name'); if char_length(txt)<2 or char_length(txt)>100 then raise exception 'Invalid category name'; end if;
    insert into public.service_categories(id,slug,name,headline,description) values(gen_random_uuid()::text,trim(both '-' from regexp_replace(lower(txt),'[^a-z0-9]+','-','g')),txt,coalesce(v->>'headline',txt),coalesce(v->>'description',''));
   when 'admin_report' then update public.reports set status=v->>'status' where reports.id=(v->>'reportId')::uuid;
   else raise exception 'Unknown admin operation';
  end case;
  return '{}'::jsonb;
 end if;
 raise exception 'Unknown operation';
end $$;
