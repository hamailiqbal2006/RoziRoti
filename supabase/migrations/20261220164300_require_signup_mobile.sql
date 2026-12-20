-- Require a Pakistani mobile number on NEW registrations, without changing existing accounts.
-- Email accounts supply contact metadata; phone Auth uses the actual Auth phone.
-- A supplied contact phone is NOT marked verified unless Supabase confirms the OTP.
create or replace function rr_private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare mobile text;
begin
 mobile:=pg_catalog.regexp_replace(coalesce(nullif(new.phone,''),new.raw_user_meta_data->>'phone',''),'[[:space:]()-]','','g');
 if mobile !~ '^(\+92|92|0)3[0-9]{9}$' then
   raise exception 'A valid Pakistani mobile number is required';
 end if;
 mobile:='+92'||right(mobile,10);
 insert into public.profiles(id,role,full_name,email,phone,city_id,area_id,text_first)
 values(new.id,case when new.raw_user_meta_data->>'role'='worker' then 'worker' else 'customer' end,
 left(case when char_length(trim(coalesce(new.raw_user_meta_data->>'full_name','')))>=2 then trim(new.raw_user_meta_data->>'full_name') else 'Member' end,100),
 coalesce(new.email,''),mobile,new.raw_user_meta_data->>'city_id',new.raw_user_meta_data->>'area_id',
 coalesce(new.raw_user_meta_data->'text_first'='true'::jsonb,false))
 on conflict(id) do nothing;
 return new;
end $$;
