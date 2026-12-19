-- Separate public portfolio media from private request/message images.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('rr-worker-media','rr-worker-media',true,1572864,array['image/jpeg','image/png','image/webp']),
       ('rr-private-media','rr-private-media',false,1572864,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create or replace function rr_private.owns_media(bucket text,object_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and rr_private.active_user()
  and split_part(object_path,'/',1)=auth.uid()::text
  and exists(select 1 from storage.objects o where o.bucket_id=bucket and o.name=object_path)
$$;
create or replace function rr_private.read_private_media(object_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select rr_private.active_user() and (
  split_part(object_path,'/',1)=auth.uid()::text
  or exists(select 1 from public.service_requests r where object_path=any(r.attachment_urls) and auth.uid() in (r.customer_id,r.worker_id))
  or exists(select 1 from public.messages m where m.attachment_url=object_path and rr_private.participant(m.conversation_id))
 )
$$;
revoke all on function rr_private.owns_media(text,text),rr_private.read_private_media(text) from public,anon,authenticated;
grant execute on function rr_private.read_private_media(text) to authenticated;

create policy rr_public_media_insert on storage.objects for insert to authenticated
with check(bucket_id='rr-worker-media' and rr_private.active_user() and split_part(name,'/',1)=auth.uid()::text);
create policy rr_public_media_owner_select on storage.objects for select to authenticated
using(bucket_id='rr-worker-media' and split_part(name,'/',1)=auth.uid()::text and rr_private.active_user());
create policy rr_private_media_insert on storage.objects for insert to authenticated
with check(bucket_id='rr-private-media' and rr_private.active_user() and split_part(name,'/',1)=auth.uid()::text);
create policy rr_private_media_participant_select on storage.objects for select to authenticated
using(bucket_id='rr-private-media' and rr_private.read_private_media(name));
-- No UPDATE/DELETE from browser: preserve referenced attachments and avoid overwrite.
commit;
