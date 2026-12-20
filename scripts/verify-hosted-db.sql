-- Run only in the dedicated Rozi Roti project as a trusted database operator.
-- All generated test users and records are rolled back on successful completion.
-- Do not run against an unrelated database.
begin;
do $verify$
declare
 c uuid:=gen_random_uuid(); w uuid:=gen_random_uuid(); o uuid:=gen_random_uuid(); a uuid:=gen_random_uuid();
 ids jsonb; s jsonb; req jsonb; nextids jsonb; denied boolean;
begin
 insert into auth.users(id,email,raw_user_meta_data) values
 (c,c||'@example.test',jsonb_build_object('phone','03000000000','full_name','QA customer','role','customer','city_id','city-khi','area_id','area-khi-dha')),
 (w,w||'@example.test',jsonb_build_object('phone','03000000000','full_name','QA worker','role','worker','city_id','city-khi','area_id','area-khi-dha')),
 (o,o||'@example.test',jsonb_build_object('phone','03000000000','full_name','QA outsider','role','admin','city_id','city-khi','area_id','area-khi-dha')),
 (a,a||'@example.test',jsonb_build_object('phone','03000000000','full_name','QA admin','role','customer'));
 update public.profiles set role='admin' where id=a;
 if (select role from public.profiles where id=o)<>'customer' then raise exception 'Privilege escalation';end if;
 perform set_config('request.jwt.claim.sub',w::text,true);
 execute 'set local role authenticated';
 perform public.rr_action('worker',jsonb_build_object('profession','Electrician','cityId','city-khi','categorySlugs',jsonb_build_array('electrical'),'serviceAreaIds',jsonb_build_array('city-khi:all'),'available',true,'yearsExperience',5,'portfolio','[]'::jsonb,'shopAddress','QA public shop','shopLat',24.8,'shopLng',67.1));
 perform public.rr_action('profile',jsonb_build_object('textFirst',true));
 execute 'reset role';perform set_config('request.jwt.claim.sub','',true);execute 'set local role anon';
 s:=public.rr_snapshot();
 if jsonb_array_length(s->'profiles')<>0 or not exists(select 1 from jsonb_array_elements(s->'workers') h where h->>'user_id'=w::text) then raise exception 'Guest directory failed';end if;
 if not exists(select 1 from jsonb_array_elements(s->'workers') h where h->>'user_id'=w::text and h->>'shop_address'='QA public shop' and not (h?'text_first')) then raise exception 'Shop or preference privacy failed';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',c::text,true);execute 'set local role authenticated';
 req:=jsonb_build_object('workerId',w,'categorySlug','electrical','title','QA socket repair','description','pankha','cityId','city-khi','areaId','city-khi:other','privateAddress','QA private custom location','preferredDate','2099-01-01','preferredWindow','Morning');
 ids:=public.rr_action('request',req);
 if not exists(select 1 from jsonb_array_elements(public.rr_snapshot()->'conversations') h where h->>'id'=ids->>'conversationId' and h->'text_first_participant_ids' @> jsonb_build_array(w)) then raise exception 'Chat preference missing';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',o::text,true);execute 'set local role authenticated';
 s:=public.rr_snapshot();
 if jsonb_array_length(s->'requests')<>0 or jsonb_array_length(s->'messages')<>0 then raise exception 'Private data exposed';end if;
 denied:=false;begin perform public.rr_action('message',jsonb_build_object('conversationId',ids->>'conversationId','body','unauthorized'));exception when others then denied:=true;end;
 if not denied then raise exception 'Outsider could message';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',w::text,true);execute 'set local role authenticated';
 denied:=false;begin perform public.rr_action('transition',jsonb_build_object('bookingId',ids->>'bookingId','nextStatus','In progress'));exception when others then denied:=true;end;
 if not denied then raise exception 'Started before acceptance';end if;
 if (public.rr_snapshot()->'requests'->0->>'private_address')<>'' then raise exception 'Pending address exposed';end if;
 denied:=false;begin perform public.rr_action('message',jsonb_build_object('conversationId',ids->>'conversationId','body','premature'));exception when others then denied:=true;end;
 if not denied then raise exception 'Chat allowed before acceptance';end if;
 perform public.rr_action('transition',jsonb_build_object('bookingId',ids->>'bookingId','nextStatus','Discussing'));
 denied:=false;begin perform public.rr_action('quote',jsonb_build_object('requestId',ids->>'requestId'));exception when others then denied:=true;end;
 if not denied then raise exception 'Old quotation flow still enabled';end if;
 perform public.rr_action('message',jsonb_build_object('conversationId',ids->>'conversationId','body','QA message'));
 if not exists(select 1 from jsonb_array_elements(public.rr_snapshot()->'workers') h where h->>'user_id'=w::text and (h->>'available')::boolean) then raise exception 'Chat started work';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',c::text,true);execute 'set local role authenticated';
 if jsonb_array_length(public.rr_snapshot()->'messages')<2 then raise exception 'Chat missing';end if;
 denied:=false;begin perform public.rr_action('transition',jsonb_build_object('bookingId',ids->>'bookingId','nextStatus','In progress'));exception when others then denied:=true;end;
 if not denied then raise exception 'Customer could start work';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',w::text,true);execute 'set local role authenticated';
 perform public.rr_action('transition',jsonb_build_object('bookingId',ids->>'bookingId','nextStatus','In progress'));
 if not exists(select 1 from jsonb_array_elements(public.rr_snapshot()->'workers') h where h->>'user_id'=w::text and (h->>'busy')::boolean and not (h->>'available')::boolean) then raise exception 'Worker was not marked busy';end if;
 denied:=false;begin perform public.rr_action('worker','{"available":true}'::jsonb);exception when others then denied:=true;end;
 if not denied then raise exception 'Worker edited availability during active work';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',o::text,true);execute 'set local role authenticated';
 denied:=false;begin perform public.rr_action('request',req);exception when others then denied:=true;end;
 if not denied then raise exception 'Busy worker accepted another request';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',c::text,true);execute 'set local role authenticated';
 denied:=false;begin perform public.rr_action('transition',jsonb_build_object('bookingId',ids->>'bookingId','nextStatus','Completed'));exception when others then denied:=true;end;
 if not denied then raise exception 'Customer could complete job';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',w::text,true);execute 'set local role authenticated';
 perform public.rr_action('transition',jsonb_build_object('bookingId',ids->>'bookingId','nextStatus','Completed'));
 if not exists(select 1 from jsonb_array_elements(public.rr_snapshot()->'workers') h where h->>'user_id'=w::text and not (h->>'busy')::boolean and (h->>'available')::boolean) then raise exception 'Worker did not become available';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',c::text,true);execute 'set local role authenticated';
 denied:=false;begin perform public.rr_action('request',req);exception when others then denied:=sqlerrm like '%rate your completed work%';end;
 if not denied then raise exception 'Required review gate failed';end if;
 perform public.rr_action('review',jsonb_build_object('bookingId',ids->>'bookingId','rating',5,'comment',''));
 nextids:=public.rr_action('request',req);
 perform public.rr_action('transition',jsonb_build_object('bookingId',nextids->>'bookingId','nextStatus','Cancelled'));
 perform public.rr_action('block',jsonb_build_object('conversationId',ids->>'conversationId'));
 execute 'reset role';perform set_config('request.jwt.claim.sub',w::text,true);execute 'set local role authenticated';
 denied:=false;begin perform public.rr_action('message',jsonb_build_object('conversationId',ids->>'conversationId','body','blocked'));exception when others then denied:=true;end;
 if not denied then raise exception 'Blocked worker could message';end if;
 execute 'reset role';perform set_config('request.jwt.claim.sub',a::text,true);execute 'set local role authenticated';
 perform public.rr_action('admin_suspend',jsonb_build_object('userId',w,'suspended',true));
 execute 'reset role';perform set_config('request.jwt.claim.sub',w::text,true);execute 'set local role authenticated';
 denied:=false;begin perform public.rr_action('worker',jsonb_build_object('available',true));exception when others then denied:=true;end;
 if not denied then raise exception 'Suspended worker could update';end if;
 execute 'reset role';raise notice 'Rozi Roti hosted workflow passed';
end $verify$;
rollback;
select 'PASS: hosted transaction rolled back' as result,(select count(*) from public.profiles) as existing_profiles;
