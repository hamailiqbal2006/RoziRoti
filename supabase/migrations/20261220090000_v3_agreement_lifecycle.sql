-- Separate request acceptance, mutual agreement, and explicit work start.
alter table public.service_requests drop constraint service_requests_status_check;
alter table public.service_requests add constraint service_requests_status_check check(status in ('Requested','Discussing','Quoted','Confirmed','In progress','Completed','Rejected','Cancelled'));
alter table public.bookings drop constraint bookings_status_check;
alter table public.bookings add constraint bookings_status_check check(status in ('Requested','Discussing','Quoted','Confirmed','In progress','Completed','Rejected','Cancelled'));
alter table public.quotations add column work_scope text not null default '', add column service_address text not null default '', add column scheduled_date date, add column scheduled_window text not null default '';
alter table public.messages add column audio_url text, add column audio_duration_seconds int check(audio_duration_seconds between 1 and 90), add column event_status text;
-- Old unconfirmed price offers require fresh agreement; retain historical records.
update public.quotations set status='Declined' where status='Pending' or (status='Accepted' and exists(select 1 from public.bookings b where b.request_id=quotations.request_id and b.status='Quoted'));
update public.bookings set status='Discussing',quotation_id=null,agreed_amount_pkr=null where status='Quoted';
update public.service_requests set status='Discussing' where status='Quoted';
-- Old migration turned off availability during work. Restore manual availability for migrated active jobs only.
update public.worker_profiles w set available=true where exists(select 1 from public.bookings b where b.worker_id=w.user_id and b.status in ('Confirmed','In progress'));
drop policy rr_request_read on public.service_requests;
create policy rr_request_read on public.service_requests for select to authenticated using(rr_private.active_user() and (customer_id=auth.uid() or (worker_id=auth.uid() and status not in ('Requested','Rejected','Cancelled')) or rr_private.admin_user()));
drop policy rr_booking_read on public.bookings;
create policy rr_booking_read on public.bookings for select to authenticated using(rr_private.active_user() and (customer_id=auth.uid() or (worker_id=auth.uid() and status not in ('Requested','Rejected','Cancelled')) or rr_private.admin_user()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('rr-voice-media','rr-voice-media',false,4194304,array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav']) on conflict(id) do nothing;
create or replace function rr_private.read_voice_media(object_path text) returns boolean language sql stable security definer set search_path='' as $$
 select rr_private.active_user() and (split_part(object_path,'/',1)=auth.uid()::text or exists(select 1 from public.messages m where m.audio_url=object_path and rr_private.participant(m.conversation_id)))
$$;
revoke all on function rr_private.read_voice_media(text) from public,anon,authenticated;
grant execute on function rr_private.read_voice_media(text) to authenticated;
create policy rr_voice_insert on storage.objects for insert to authenticated with check(bucket_id='rr-voice-media' and rr_private.active_user() and split_part(name,'/',1)=auth.uid()::text);
create policy rr_voice_read on storage.objects for select to authenticated using(bucket_id='rr-voice-media' and rr_private.read_voice_media(name));
create or replace function rr_private.open_conversation(a uuid,b uuid,bid uuid default null,rid uuid default null) returns uuid language plpgsql set search_path='' as $$
declare cid uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended(least(a,b)::text||greatest(a,b)::text,0));
 if exists(select 1 from public.conversations c where cardinality(c.blocked_by)>0 and exists(select 1 from public.conversation_participants p where p.conversation_id=c.id and p.user_id=a) and exists(select 1 from public.conversation_participants p where p.conversation_id=c.id and p.user_id=b)) then raise exception 'Conversation blocked'; end if;
 select c.id into cid from public.conversations c where (rid is not null and c.request_id=rid or rid is null and c.request_id is null) and exists(select 1 from public.conversation_participants p where p.conversation_id=c.id and p.user_id=a) and exists(select 1 from public.conversation_participants p where p.conversation_id=c.id and p.user_id=b) order by c.last_message_at desc limit 1;
 if cid is null then
  insert into public.conversations(booking_id,request_id) values(bid,rid) returning id into cid;
  insert into public.conversation_participants(conversation_id,user_id) values(cid,a),(cid,b);
 end if;
 return cid;
end $$;
-- Account lifecycle; no identity documents are collected.
alter table public.profiles add column deactivated_at timestamptz, add column deletion_requested_at timestamptz;
create or replace function rr_private.active_user() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and not p.suspended and p.deactivated_at is null)
$$;
create or replace function rr_private.public_worker(wid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.worker_profiles w join public.profiles p on p.id=w.user_id where w.user_id=wid and w.published and not p.suspended and p.deactivated_at is null)
$$;
create or replace function rr_private.pair_blocked(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.conversations c where cardinality(c.blocked_by)>0 and (select count(*) from public.conversation_participants p where p.conversation_id=c.id and p.user_id in(select cp.user_id from public.conversation_participants cp where cp.conversation_id=cid))=2)
$$;
revoke all on function rr_private.pair_blocked(uuid) from public,anon,authenticated;
create or replace function rr_private.snapshot() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid(); active boolean:=rr_private.active_user(); adm boolean:=rr_private.admin_user();
begin
 return jsonb_build_object(
 'profiles',coalesce((select jsonb_agg(to_jsonb(p)) from public.profiles p where p.id=u or adm),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(to_jsonb(c) order by c.sort_order) from public.service_categories c where c.active or adm),'[]'::jsonb),
 'workers',coalesce((select jsonb_agg(to_jsonb(w)||jsonb_build_object('full_name',p.full_name,'avatar_url',p.avatar_url,
  'manual_available',w.available, 'available',w.available and not exists(select 1 from public.bookings b where b.worker_id=w.user_id and b.status in ('Confirmed','In progress')), 'reserved',exists(select 1 from public.bookings b where b.worker_id=w.user_id and b.status='Confirmed'), 'busy',exists(select 1 from public.bookings b where b.worker_id=w.user_id and b.status='In progress'),
  'category_slugs',array(select s.category_slug from public.worker_services s join public.service_categories c on c.slug=s.category_slug where s.worker_id=w.user_id and (c.active or adm or w.user_id=u)),
  'service_area_ids',array(select a.area_id from public.service_areas a where a.worker_id=w.user_id)))
 from public.worker_profiles w join public.profiles p on p.id=w.user_id
 where (w.published and not p.suspended and p.deactivated_at is null) or (active and w.user_id=u) or adm),'[]'::jsonb),
 'requests',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('customer_name',c.full_name,'worker_name',w.full_name, 'private_address',case when r.worker_id=u and r.status in ('Requested','Rejected','Cancelled') then '' else r.private_address end))
  from public.service_requests r join public.profiles c on c.id=r.customer_id join public.profiles w on w.id=r.worker_id
  where active and (r.customer_id=u or r.worker_id=u or adm)),'[]'::jsonb),
 'quotations',coalesce((select jsonb_agg(to_jsonb(q)) from public.quotations q join public.service_requests r on r.id=q.request_id where active and (r.customer_id=u or r.worker_id=u or adm)),'[]'::jsonb),
 'bookings',coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object('customer_name',c.full_name,'worker_name',w.full_name, 'private_address',case when b.worker_id=u and b.status in ('Requested','Rejected','Cancelled') then '' else b.private_address end))
  from public.bookings b join public.profiles c on c.id=b.customer_id join public.profiles w on w.id=b.worker_id where active and (b.customer_id=u or b.worker_id=u or adm)),'[]'::jsonb),
 'conversations',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object(
  'participant_ids',array(select cp.user_id from public.conversation_participants cp where cp.conversation_id=c.id),
  'participant_names',(select jsonb_object_agg(p.id,p.full_name) from public.conversation_participants cp join public.profiles p on p.id=cp.user_id where cp.conversation_id=c.id),
  'participant_roles',(select jsonb_object_agg(p.id,p.role) from public.conversation_participants cp join public.profiles p on p.id=cp.user_id where cp.conversation_id=c.id),
  'last_message_preview',coalesce((select left(m.body,160) from public.messages m where m.conversation_id=c.id order by m.created_at desc limit 1),'Conversation started.')))
 from public.conversations c where active and rr_private.participant(c.id)),'[]'::jsonb),
 'messages',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('sender_name',p.full_name) order by m.created_at)
 from public.messages m join public.profiles p on p.id=m.sender_id where active and rr_private.participant(m.conversation_id)),'[]'::jsonb),
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'booking_id',case when active and (r.customer_id=u or r.worker_id=u or adm) then r.booking_id::text else '' end,
 'customer_id',case when active and (r.customer_id=u or r.worker_id=u or adm) then r.customer_id::text else '' end,
 'customer_name',case when active and (r.customer_id=u or r.worker_id=u or adm) then p.full_name else 'Customer' end,
 'worker_id',r.worker_id,'rating',r.rating,'comment',r.comment,'created_at',r.created_at))
 from public.reviews r join public.profiles p on p.id=r.customer_id where rr_private.public_worker(r.worker_id) or (active and (r.customer_id=u or r.worker_id=u or adm))),'[]'::jsonb),
 'reports',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('reporter_name',p.full_name,'target_user_name',q.full_name))
 from public.reports r join public.profiles p on p.id=r.reporter_id join public.profiles q on q.id=r.target_user_id where active and (r.reporter_id=u or adm)),'[]'::jsonb)
 );
end $$;

-- Correct precedence: cast the JSON value, not the key.
create or replace function rr_private.action(op text,v jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); actor public.profiles; attachments text[]; r public.service_requests; q public.quotations; b public.bookings; w public.worker_profiles; c public.conversations;
 id uuid; cid uuid; target uuid; next_status text; categories text[]; areas text[]; txt text;
begin
 if u is null then raise exception 'Authentication required'; end if;
 select * into actor from public.profiles where profiles.id=u for update;
 if not found or actor.suspended then raise exception 'Active account required'; end if;
 if op in ('deactivate','request_deletion','reactivate') then
  if actor.role='admin' then raise exception 'Administrator accounts must contact support'; end if;
  if op='reactivate' then update public.profiles set deactivated_at=null,deletion_requested_at=null,updated_at=now() where profiles.id=u;return '{}'::jsonb;end if;
  if actor.role='worker' then perform 1 from public.worker_profiles where user_id=u for update;end if;
  if exists(select 1 from public.bookings where u in (customer_id,worker_id) and status not in ('Completed','Cancelled','Rejected')) then raise exception 'Close your open requests and jobs first';end if;
  update public.profiles set deactivated_at=coalesce(deactivated_at,now()),deletion_requested_at=case when op='request_deletion' then coalesce(deletion_requested_at,now()) else deletion_requested_at end,updated_at=now() where profiles.id=u;
  return '{}'::jsonb;
 end if;
 if actor.deactivated_at is not null then raise exception 'Reactivate your account first'; end if;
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
  if v?'available' and exists(select 1 from public.bookings where worker_id=u and status in ('Confirmed','In progress')) then raise exception 'You have an active job'; end if;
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
  perform 1 from public.worker_profiles where user_id=target for update;
  if exists(select 1 from public.bookings where worker_id=target and status in ('Confirmed','In progress')) then raise exception 'Worker is currently working'; end if;
  if exists(select 1 from public.service_requests where worker_id=target and customer_id=u and status in ('Requested','Discussing','Quoted','Confirmed','In progress')) then raise exception 'You already have an open request with this worker'; end if;
  if not rr_private.public_worker(target) or not exists(select 1 from public.worker_profiles wp where wp.user_id=target and wp.available and wp.city_id=v->>'cityId') then raise exception 'Professional is not available in this city'; end if;
  if not exists(select 1 from public.worker_services s join public.service_categories k on k.slug=s.category_slug where s.worker_id=target and s.category_slug=v->>'categorySlug' and k.active) or not exists(select 1 from public.service_areas a where a.worker_id=target and (a.area_id=v->>'areaId' or a.area_id=(v->>'cityId')||':all')) or not exists(select 1 from rr_private.service_locations loc where loc.city_id=v->>'cityId' and loc.area_id=v->>'areaId' and loc.area_id not like '%:all') then raise exception 'Service is outside the worker service area'; end if;
  
  attachments:=array(select jsonb_array_elements_text(coalesce(v->'attachmentUrls','[]'::jsonb)));
  if cardinality(attachments)>3 or exists(select 1 from unnest(attachments) a where not rr_private.owns_media('rr-private-media',a)) then raise exception 'Invalid request attachments'; end if;
  insert into public.service_requests(customer_id,worker_id,category_slug,title,description,city_id,area_id,private_address,preferred_date,preferred_window,attachment_urls)
  values(u,target,v->>'categorySlug',trim(v->>'title'),trim(v->>'description'),v->>'cityId',v->>'areaId',trim(v->>'privateAddress'),(v->>'preferredDate')::date,v->>'preferredWindow',attachments) returning * into r;
  insert into public.bookings(request_id,customer_id,worker_id,category_slug,title,city_id,area_id,private_address,scheduled_date,scheduled_window,events)
  values(r.id,u,target,r.category_slug,r.title,r.city_id,r.area_id,r.private_address,r.preferred_date,r.preferred_window,jsonb_build_array(rr_private.event('Requested',u,actor.role,'Service request submitted.'))) returning * into b;
  cid:=rr_private.open_conversation(u,target,b.id,r.id);
  if exists(select 1 from public.conversations where conversations.id=cid and cardinality(blocked_by)>0) then raise exception 'Conversation blocked'; end if;
  insert into public.messages(conversation_id,sender_id,body,read_by) values(cid,u,left(r.description,2000),array[u]);
  update public.conversations set last_message_at=now() where conversations.id=cid;
  return jsonb_build_object('requestId',r.id,'bookingId',b.id,'conversationId',cid);
 elsif op='quote' then
  select * into r from public.service_requests where service_requests.id=(v->>'requestId')::uuid for update;
  if not found or r.worker_id<>u or actor.role<>'worker' or r.status not in ('Discussing','Quoted') then raise exception 'Request not open for your quotation'; end if;
  if exists(select 1 from public.conversations where request_id=r.id and rr_private.pair_blocked(conversations.id)) then raise exception 'Conversation blocked'; end if;
  if char_length(trim(coalesce(v->>'workScope','')))<4 or char_length(trim(coalesce(v->>'workScope','')))>1000 or char_length(trim(coalesce(v->>'serviceAddress',''))) not between 4 and 300 or char_length(trim(coalesce(v->>'scheduledWindow',''))) not between 2 and 80 or (v->>'scheduledDate') is null or (v->>'scheduledDate')::date < (now() at time zone 'Asia/Karachi')::date then raise exception 'Enter work details, location, date and time'; end if;
  update public.quotations set status='Declined' where request_id=r.id and status='Pending';
  insert into public.quotations(request_id,worker_id,amount_pkr,estimated_duration,note,work_scope,service_address,scheduled_date,scheduled_window) values(r.id,u,(v->>'amountPkr')::int,trim(v->>'estimatedDuration'),coalesce(trim(v->>'note'),''),trim(v->>'workScope'),trim(v->>'serviceAddress'),(v->>'scheduledDate')::date,trim(v->>'scheduledWindow')) returning * into q;
  update public.service_requests set status='Quoted' where service_requests.id=r.id;
  update public.bookings set status='Quoted',updated_at=now(),events=events||jsonb_build_array(rr_private.event('Quoted',u,actor.role,'Quotation sent.')) where request_id=r.id;
  return jsonb_build_object('id',q.id);
 elsif op in ('accept_quote','decline_quote') then
  select * into q from public.quotations where quotations.id=(v->>'quotationId')::uuid;
  if not found then raise exception 'Quotation not found'; end if;
  select * into r from public.service_requests where service_requests.id=q.request_id for update;
  select * into q from public.quotations where quotations.id=q.id for update;
  if r.customer_id<>u or actor.role<>'customer' or r.status<>'Quoted' or q.status<>'Pending' then raise exception 'Quotation is not pending for your request'; end if;
  if op='decline_quote' then
   update public.quotations set status='Declined' where quotations.id=q.id;
   update public.service_requests set status='Discussing' where service_requests.id=r.id;
   update public.bookings set status='Discussing',updated_at=now(),events=events||jsonb_build_array(rr_private.event('Discussing',u,actor.role,'Customer requested changes.')) where request_id=r.id;
   return '{}'::jsonb;
  end if;
  perform 1 from public.worker_profiles where user_id=r.worker_id for update;
  if not rr_private.public_worker(r.worker_id) or not exists(select 1 from public.worker_profiles where user_id=r.worker_id and available) or exists(select 1 from public.bookings where worker_id=r.worker_id and status in ('Confirmed','In progress')) then raise exception 'Worker is currently unavailable'; end if;
  if exists(select 1 from public.conversations where request_id=r.id and rr_private.pair_blocked(conversations.id)) then raise exception 'Conversation blocked'; end if;
  if q.scheduled_date is null or q.scheduled_date < (now() at time zone 'Asia/Karachi')::date then raise exception 'Request a new proposal with a valid date'; end if;
  update public.quotations set status=case when quotations.id=q.id then 'Accepted' else 'Declined' end where request_id=r.id;
  update public.service_requests set status='Confirmed' where service_requests.id=r.id;
  update public.bookings set status='Confirmed',quotation_id=q.id,agreed_amount_pkr=q.amount_pkr,private_address=q.service_address,scheduled_date=q.scheduled_date,scheduled_window=q.scheduled_window,updated_at=now(),events=events||jsonb_build_array(rr_private.event('Confirmed',u,actor.role,'Customer accepted work agreement.')) where request_id=r.id returning * into b;
  return jsonb_build_object('id',b.id);
 elsif op in ('transition','decline_request') then
  if op='decline_request' then
   select * into r from public.service_requests where service_requests.id=(v->>'requestId')::uuid for update;
   if not found or r.worker_id<>u or r.status not in ('Requested','Discussing','Quoted') then raise exception 'Cannot decline this request'; end if;
   select * into b from public.bookings where request_id=r.id for update;
   next_status:='Rejected';
  else
   select * into b from public.bookings where bookings.id=(v->>'bookingId')::uuid;
   if not found then raise exception 'Booking not found'; end if;
   select * into r from public.service_requests where service_requests.id=b.request_id for update;
   select * into b from public.bookings where bookings.id=b.id for update;
   next_status:=v->>'nextStatus';
  end if;
  if not found or u not in (b.customer_id,b.worker_id) then raise exception 'Booking access denied'; end if;
  if not ((next_status='Discussing' and b.status='Requested' and u=b.worker_id) or
          (next_status='Rejected' and b.status in ('Requested','Discussing','Quoted') and u=b.worker_id) or
          (next_status='In progress' and b.status='Confirmed' and u=b.worker_id) or
          (next_status='Completed' and b.status='In progress' and u=b.worker_id) or
          (next_status='Cancelled' and b.status not in ('Completed','Cancelled','Rejected','In progress'))) then raise exception 'Invalid status transition'; end if;
  perform 1 from public.worker_profiles where user_id=b.worker_id for update;
  if next_status in ('Discussing','In progress') and exists(select 1 from public.conversations where request_id=b.request_id and rr_private.pair_blocked(conversations.id)) then raise exception 'Conversation blocked'; end if;
  if next_status='Discussing' and (not exists(select 1 from public.worker_profiles where user_id=b.worker_id and available) or exists(select 1 from public.bookings where worker_id=b.worker_id and status in ('Confirmed','In progress'))) then raise exception 'Worker is currently unavailable'; end if;
  update public.bookings set status=next_status,updated_at=now(),events=events||jsonb_build_array(rr_private.event(next_status,u,actor.role,coalesce(v->>'note',next_status))) where bookings.id=b.id;
  update public.service_requests set status=next_status where service_requests.id=b.request_id;
  if next_status in ('Cancelled','Rejected') then update public.quotations set status='Declined' where request_id=b.request_id and status='Pending'; end if;
  return jsonb_build_object('id',b.id);
 elsif op='conversation' then
  target:=(v->>'workerId')::uuid;
  if target=u then raise exception 'Invalid participant'; end if;
  if actor.role='worker' then
    select cv.id into cid from public.conversations cv where exists(select 1 from public.conversation_participants where conversation_id=cv.id and user_id=u) and exists(select 1 from public.conversation_participants where conversation_id=cv.id and user_id=target) limit 1;
    if cid is null then raise exception 'Conversation not found'; end if;
    return jsonb_build_object('id',cid);
  end if;
  if actor.role<>'customer' or not rr_private.public_worker(target) then raise exception 'Invalid worker'; end if;
  cid:=rr_private.open_conversation(u,target);
  return jsonb_build_object('id',cid);
 elsif op in ('message','read','block') then
  cid:=(v->>'conversationId')::uuid;
  if not rr_private.participant(cid) then raise exception 'Conversation access denied'; end if;
  select cp.user_id into target from public.conversation_participants cp where cp.conversation_id=cid and cp.user_id<>u limit 1;
  perform pg_advisory_xact_lock(hashtextextended(least(u,target)::text||greatest(u,target)::text,0));
  select * into c from public.conversations where conversations.id=cid for update;
  if op='message' then
   if rr_private.pair_blocked(cid) then raise exception 'Conversation blocked'; end if;
   if exists(select 1 from public.conversation_participants cp join public.profiles p on p.id=cp.user_id where cp.conversation_id=cid and (p.suspended or p.deactivated_at is not null)) then raise exception 'Participant unavailable'; end if;
   if exists(select 1 from public.bookings where bookings.id=c.booking_id and status in ('Requested','Rejected','Cancelled')) then raise exception 'Request must be accepted before chatting'; end if;
   if coalesce(v->>'audioUrl','')<>'' and (not rr_private.owns_media('rr-voice-media',v->>'audioUrl') or coalesce((v->>'audioDurationSeconds')::int,0) not between 1 and 90 or coalesce(v->>'attachmentUrl','')<>'') then raise exception 'Invalid voice note'; end if;
   if coalesce(v->>'attachmentUrl','')<>'' and not rr_private.owns_media('rr-private-media',v->>'attachmentUrl') then raise exception 'Invalid message attachment'; end if;
   txt:=trim(coalesce(v->>'body',''));
   if txt='' and coalesce(v->>'attachmentUrl','')='' and coalesce(v->>'audioUrl','')='' then raise exception 'Message cannot be empty'; end if;
   insert into public.messages(conversation_id,sender_id,body,read_by,attachment_url,audio_url,audio_duration_seconds) values(cid,u,coalesce(nullif(txt,''),case when coalesce(v->>'audioUrl','')<>'' then 'Voice note' else 'Shared an image attachment.' end),array[u],nullif(v->>'attachmentUrl',''),nullif(v->>'audioUrl',''),case when coalesce(v->>'audioUrl','')<>'' then (v->>'audioDurationSeconds')::int else null end) returning messages.id into id;
   update public.conversations set last_message_at=now() where conversations.id=cid;
   return jsonb_build_object('id',id);
  elsif op='read' then update public.messages set read_by=array_append(read_by,u) where conversation_id=cid and not u=any(read_by);
  else
   if exists(select 1 from public.conversations cv where u=any(cv.blocked_by) and (select count(*) from public.conversation_participants cp where cp.conversation_id=cv.id and cp.user_id in(u,target))=2) then
    update public.conversations cv set blocked_by=array_remove(cv.blocked_by,u) where (select count(*) from public.conversation_participants cp where cp.conversation_id=cv.id and cp.user_id in (u,target))=2;
   else
    update public.conversations cv set blocked_by=array_append(cv.blocked_by,u) where (select count(*) from public.conversation_participants cp where cp.conversation_id=cv.id and cp.user_id in(u,target))=2 and not u=any(cv.blocked_by);
   end if;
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

-- Status changes are visible as system messages and create unread notifications
-- for the other participant. Ordinary messages never update booking status.
create or replace function rr_private.notify_booking_status() returns trigger language plpgsql security definer set search_path='' as $$
declare cv uuid; actor uuid:=auth.uid();
begin
 if actor is null or old.status=new.status then return new;end if;
 select id into cv from public.conversations where booking_id=new.id order by created_at desc limit 1;
 if cv is not null and actor in(new.worker_id,new.customer_id) then
  insert into public.messages(conversation_id,sender_id,body,read_by,event_status) values(cv,actor,'Work status: '||new.status,array[actor],new.status);
  update public.conversations set last_message_at=now() where id=cv;
 end if;
 return new;
end $$;
revoke all on function rr_private.notify_booking_status() from public,anon,authenticated;
create trigger rr_booking_status_notification after update of status on public.bookings for each row execute function rr_private.notify_booking_status();
