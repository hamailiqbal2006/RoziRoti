-- Request creation requires feedback for earlier completed jobs. The existing
-- authorized rr_private.action runs this invoker trigger as its own role.
-- No new public endpoints, privileges, or access to other customers' records.
create or replace function rr_private.require_review_before_request()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists (
   select 1 from public.bookings b
   where b.customer_id=new.customer_id and b.status='Completed'
     and not exists (select 1 from public.reviews r where r.booking_id=b.id)
 ) then
   raise exception 'Please rate your completed work before requesting another worker.';
 end if;
 return new;
end $$;
revoke all on function rr_private.require_review_before_request() from public, anon, authenticated;
create trigger rr_require_review before insert on public.service_requests
for each row execute function rr_private.require_review_before_request();
