-- Live marketplace: explicit grants, non-recursive RLS and transactional RPCs.
-- Apply after 001_schema, 002_rls_and_functions, 003_seed.
begin;
create schema if not exists rr_private;
revoke all on schema rr_private from public;
grant usage on schema rr_private to anon, authenticated;

alter table public.worker_profiles add column if not exists published boolean not null default false;

create or replace function rr_private.active_user() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (select 1 from public.profiles p where p.id = auth.uid() and not p.suspended)
$$;
create or replace function rr_private.admin_user() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role='admin' and not p.suspended)
$$;
create or replace function rr_private.participant(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select rr_private.active_user() and exists (select 1 from public.conversation_participants cp where cp.conversation_id=cid and cp.user_id=auth.uid())
$$;
create or replace function rr_private.public_worker(wid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (select 1 from public.worker_profiles w join public.profiles p on p.id=w.user_id
 where w.user_id=wid and w.published and not p.suspended)
$$;

-- A profile is assigned once on signup; only customer/worker are public signup roles.
create or replace function rr_private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,role,full_name,email,phone,city_id,area_id)
 values(new.id, case when new.raw_user_meta_data->>'role'='worker' then 'worker' else 'customer' end,
 left(case when char_length(trim(coalesce(new.raw_user_meta_data->>'full_name','')))>=2 then trim(new.raw_user_meta_data->>'full_name') else 'Member' end,100),
 coalesce(new.email,''),left(new.raw_user_meta_data->>'phone',40),
 new.raw_user_meta_data->>'city_id',new.raw_user_meta_data->>'area_id')
 on conflict(id) do nothing;
 return new;
end $$;
drop trigger if exists rr_create_profile on auth.users;
create trigger rr_create_profile after insert on auth.users for each row execute function rr_private.create_profile();
-- Backfill only accounts lacking a profile, without trusting metadata for admin.
insert into public.profiles(id,role,full_name,email,city_id,area_id)
select id,case when raw_user_meta_data->>'role'='worker' then 'worker' else 'customer' end,
left(case when char_length(trim(coalesce(raw_user_meta_data->>'full_name','')))>=2 then trim(raw_user_meta_data->>'full_name') else 'Member' end,100),
coalesce(email,''),raw_user_meta_data->>'city_id',raw_user_meta_data->>'area_id'
from auth.users on conflict(id) do nothing;

-- Replace recursive policies. Direct mutations are denied; RPCs are the write boundary.
do $$ declare p record; begin
 for p in select schemaname,tablename,policyname from pg_policies where schemaname='public' and tablename in
 ('profiles','worker_profiles','service_categories','worker_services','service_areas','service_requests','quotations','bookings','conversations','conversation_participants','messages','reviews','reports')
 loop execute format('drop policy %I on %I.%I',p.policyname,p.schemaname,p.tablename); end loop;
end $$;
revoke all on table public.profiles,public.worker_profiles,public.service_categories,public.worker_services,public.service_areas,public.service_requests,public.quotations,public.bookings,public.conversations,public.conversation_participants,public.messages,public.reviews,public.reports from anon, authenticated;
grant select on public.worker_profiles,public.service_categories,public.worker_services,public.service_areas to anon, authenticated;
grant select on public.profiles,public.service_requests,public.quotations,public.bookings,public.conversations,public.conversation_participants,public.messages,public.reviews,public.reports to authenticated;
create policy rr_profiles_read on public.profiles for select to authenticated using (id=auth.uid() or rr_private.admin_user());
create policy rr_worker_read on public.worker_profiles for select to anon,authenticated using (rr_private.public_worker(user_id) or (user_id=auth.uid() and rr_private.active_user()) or rr_private.admin_user());
create policy rr_category_read on public.service_categories for select to anon,authenticated using (active or rr_private.admin_user());
create policy rr_services_read on public.worker_services for select to anon,authenticated using (rr_private.public_worker(worker_id) or (worker_id=auth.uid() and rr_private.active_user()) or rr_private.admin_user());
create policy rr_areas_read on public.service_areas for select to anon,authenticated using (rr_private.public_worker(worker_id) or (worker_id=auth.uid() and rr_private.active_user()) or rr_private.admin_user());
create policy rr_request_read on public.service_requests for select to authenticated using (rr_private.active_user() and (customer_id=auth.uid() or worker_id=auth.uid() or rr_private.admin_user()));
create policy rr_quote_read on public.quotations for select to authenticated using (rr_private.active_user() and (worker_id=auth.uid() or rr_private.admin_user() or exists(select 1 from public.service_requests r where r.id=request_id and r.customer_id=auth.uid())));
create policy rr_booking_read on public.bookings for select to authenticated using (rr_private.active_user() and (customer_id=auth.uid() or worker_id=auth.uid() or rr_private.admin_user()));
create policy rr_conversation_read on public.conversations for select to authenticated using (rr_private.participant(id));
create policy rr_participants_read on public.conversation_participants for select to authenticated using (rr_private.participant(conversation_id));
create policy rr_messages_read on public.messages for select to authenticated using (rr_private.participant(conversation_id));
create policy rr_reviews_read on public.reviews for select to authenticated using (rr_private.active_user() and (customer_id=auth.uid() or worker_id=auth.uid() or rr_private.admin_user()));
create policy rr_reports_read on public.reports for select to authenticated using (rr_private.active_user() and (reporter_id=auth.uid() or rr_private.admin_user()));

-- The old endpoints lacked several ownership and transition checks.
revoke all on function public.is_admin(),public.accept_quotation(uuid),public.transition_booking_status(uuid,text,text),public.admin_verify_worker(uuid,text),public.admin_suspend_profile(uuid,boolean) from public,anon,authenticated;

-- Public listing projection and private session-specific records. Never returns other
-- users' email, phone, exact address or messages unless separately authorized.
create or replace function rr_private.snapshot() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=auth.uid(); active boolean:=rr_private.active_user(); adm boolean:=rr_private.admin_user();
begin
 return jsonb_build_object(
 'profiles',coalesce((select jsonb_agg(to_jsonb(p)) from public.profiles p where p.id=u or adm),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(to_jsonb(c) order by c.sort_order) from public.service_categories c where c.active or adm),'[]'::jsonb),
 'workers',coalesce((select jsonb_agg(to_jsonb(w)||jsonb_build_object('full_name',p.full_name,'avatar_url',p.avatar_url,
  'category_slugs',array(select s.category_slug from public.worker_services s join public.service_categories c on c.slug=s.category_slug where s.worker_id=w.user_id and (c.active or adm or w.user_id=u)),
  'service_area_ids',array(select a.area_id from public.service_areas a where a.worker_id=w.user_id)))
 from public.worker_profiles w join public.profiles p on p.id=w.user_id
 where (w.published and not p.suspended) or (active and w.user_id=u) or adm),'[]'::jsonb),
 'requests',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('customer_name',c.full_name,'worker_name',w.full_name))
  from public.service_requests r join public.profiles c on c.id=r.customer_id join public.profiles w on w.id=r.worker_id
  where active and (r.customer_id=u or r.worker_id=u or adm)),'[]'::jsonb),
 'quotations',coalesce((select jsonb_agg(to_jsonb(q)) from public.quotations q join public.service_requests r on r.id=q.request_id where active and (r.customer_id=u or r.worker_id=u or adm)),'[]'::jsonb),
 'bookings',coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object('customer_name',c.full_name,'worker_name',w.full_name))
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

create or replace function rr_private.event(s text,u uuid,r text,n text) returns jsonb
language sql set search_path='' as $$
 select jsonb_build_object('id',gen_random_uuid(),'status',s,'actorId',u,'actorRole',r,'note',left(coalesce(n,''),500),'occurredAt',now())
$$;

-- Create or reuse a single conversation for a customer/worker pair.
create or replace function rr_private.open_conversation(a uuid,b uuid,bid uuid default null,rid uuid default null) returns uuid
language plpgsql set search_path='' as $$
declare cid uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended(least(a,b)::text||greatest(a,b)::text,0));
 select c.id into cid from public.conversations c where exists(select 1 from public.conversation_participants p where p.conversation_id=c.id and p.user_id=a) and exists(select 1 from public.conversation_participants p where p.conversation_id=c.id and p.user_id=b) limit 1;
 if cid is null then
  insert into public.conversations(booking_id,request_id) values(bid,rid) returning id into cid;
  insert into public.conversation_participants(conversation_id,user_id) values(cid,a),(cid,b);
 elsif bid is not null then
  update public.conversations set booking_id=bid,request_id=rid where id=cid;
 end if;
 return cid;
end $$;

create table rr_private.service_locations (area_id text primary key, city_id text not null);
insert into rr_private.service_locations(area_id,city_id) values
 ('area-khi-dha','city-khi'),
 ('area-khi-gulshan','city-khi'),
 ('area-khi-pechs','city-khi'),
 ('area-khi-nazimabad','city-khi'),
 ('area-khi-jauhar','city-khi'),
 ('area-lhr-gulberg','city-lhr'),
 ('area-lhr-dha','city-lhr'),
 ('area-lhr-model','city-lhr'),
 ('area-lhr-johar','city-lhr'),
 ('area-isb-f6','city-isb'),
 ('area-isb-f10','city-isb'),
 ('area-isb-g11','city-isb'),
 ('area-rwp-saddar','city-rwp'),
 ('area-rwp-bahria','city-rwp'),
 ('area-ryk-central','city-ryk'),
 ('area-bwp-central','city-bwp'),
 ('area-mul-central','city-mul');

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
   if jsonb_typeof(v->'portfolio')<>'array' or jsonb_array_length(v->'portfolio')>8 or octet_length(v->'portfolio'::text)>16000 then raise exception 'Invalid portfolio'; end if;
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

-- Internal privileged functions live outside the exposed API schema.
-- Public wrappers are explicitly granted and do not execute with owner privileges.
create or replace function public.rr_snapshot() returns jsonb language sql stable security invoker set search_path='' as $$select rr_private.snapshot()$$;
create or replace function public.rr_action(op text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$select rr_private.action(op,payload)$$;
revoke all on all functions in schema rr_private from public,anon,authenticated;
grant execute on function rr_private.active_user(),rr_private.admin_user(),rr_private.participant(uuid),rr_private.public_worker(uuid),rr_private.snapshot() to anon,authenticated;
grant execute on function rr_private.action(text,jsonb) to authenticated;
revoke all on function public.rr_snapshot(),public.rr_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.rr_snapshot() to anon,authenticated;
grant execute on function public.rr_action(text,jsonb) to authenticated;

-- Realtime notifications are gated by the SELECT policies above; no private snapshots are broadcast.
do $$ declare tbl text; begin
 if exists (select 1 from pg_publication where pubname='supabase_realtime') then
  foreach tbl in array array['profiles','worker_profiles','service_categories','worker_services','service_areas','service_requests','quotations','bookings','conversations','conversation_participants','messages','reviews','reports'] loop
   if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=tbl) then
    execute format('alter publication supabase_realtime add table public.%I',tbl);
   end if;
  end loop;
 end if;
end $$;
commit;
