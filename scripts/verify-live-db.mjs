import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const db=new PGlite()
const customer='9b197065-78df-4a96-9a81-54cb5f22cf00'
const worker='29ea3c7d-8c91-48b9-9177-ccc18f40212f'
const other='872f1722-7a3a-44c5-b5ea-dfa7a6102171'
const admin='72bf1722-7a3a-44c5-b5ea-dfa7a6102172'
try {
 await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create schema storage;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text, name text, unique(bucket_id,name));
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant select,insert on storage.objects to authenticated;
  create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  grant usage on schema auth to anon,authenticated;
  grant execute on function auth.uid() to anon,authenticated;
 `)
 for(const file of (await readdir(new URL('../supabase/migrations/',import.meta.url))).sort()) {
  if(!file.endsWith('.sql'))continue
  // PGlite supplies PostgreSQL's built-in gen_random_uuid; the hosted pgcrypto extension
  // is not needed to exercise the schema/workflow in this isolated test.
  const sql=(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8')).replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i,'')
  await db.exec(sql)
  console.log('Applied',file)
 }
 for(const [id,name,role] of [[customer,'Customer','customer'],[worker,'Worker','worker'],[other,'Unrelated','admin'],[admin,'Moderator','customer']]) {
  await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',[id,name+'@example.test',JSON.stringify({full_name:name,role,city_id:'city-khi',area_id:'area-khi-dha'})])
 }
 await db.query("update public.profiles set role='admin' where id=$1",[admin])
 async function as(id){
   await db.exec('reset role')
   await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||''])
   await db.exec('set role '+(id?'authenticated':'anon'))
 }
 const snapshot=async()=> (await db.query('select public.rr_snapshot() as data')).rows[0].data
 const act=async(op,payload={})=>(await db.query('select public.rr_action($1,$2::jsonb) as data',[op,JSON.stringify(payload)])).rows[0].data
 await as(null)
 assert.equal((await snapshot()).profiles.length,0)
 await assert.rejects(()=>act('admin_category',{categoryId:'cat-ac',active:false}))
 await as(other)
 assert.equal((await snapshot()).profiles[0].role,'customer','user-supplied admin metadata rejected')
 await assert.rejects(()=>act('admin_category',{categoryId:'cat-ac',active:false}),/Administrator/)
 await assert.rejects(()=>db.query("update public.profiles set role='admin'"),/permission denied/)
 await as(worker)
 await assert.rejects(()=>act('worker',{cityId:'city-khi',categorySlugs:['electrical'],serviceAreaIds:['area-lhr-dha']}),/selected city/)
 await act('worker',{profession:'Electrician',cityId:'city-khi',categorySlugs:['electrical'],serviceAreaIds:['city-khi:all'],available:true,yearsExperience:5,portfolio:[]})
 await as(null)
 assert.equal((await snapshot()).workers.length,1)
 assert.equal((await snapshot()).profiles.length,0)
 assert.equal((await snapshot()).workers[0].full_name,'Worker')
 await as(customer)
 const request={workerId:worker,categorySlug:'electrical',title:'Repair wall socket',description:'Repair the socket in the living room.',cityId:'city-khi',areaId:'city-khi:other',privateAddress:'House 12, custom landmark',preferredDate:'2099-01-01',preferredWindow:'Morning'}
 await assert.rejects(()=>act('request',{...request,areaId:'area-lhr-dha'}),/outside/)
 const attachment=customer+'/test.jpg'
 await db.query("insert into storage.objects(bucket_id,name) values('rr-private-media',$1)",[attachment])
 await assert.rejects(()=>act('request',{...request,attachmentUrls:[other+'/stolen.jpg']}),/Invalid request attachments/)
 const ids=await act('request',{...request,attachmentUrls:[attachment]})
 const cust=await snapshot()
 assert.equal(cust.requests.length,1);assert.equal(cust.bookings.length,1);assert.equal(cust.conversations.length,1)
 await assert.rejects(()=>act('transition',{bookingId:ids.bookingId,nextStatus:'Completed'}),/Invalid/)
 await assert.rejects(()=>act('review',{bookingId:ids.bookingId,rating:5,comment:'Great work'}),/Completed/)
 await as(other)
 assert.equal((await snapshot()).requests.length,0)
 assert.equal((await snapshot()).messages.length,0)
 assert.equal((await db.query('select * from storage.objects')).rows.length,0)
 assert.equal((await db.query('select * from public.messages')).rows.length,0)
 assert.equal((await db.query('select * from public.conversation_participants')).rows.length,0)
 await assert.rejects(()=>act('message',{conversationId:ids.conversationId,body:'unauthorized'}),/access denied/)
 await assert.rejects(()=>act('transition',{bookingId:ids.bookingId,nextStatus:'Cancelled'}),/access denied/)
 await as(worker)
 assert.equal((await snapshot()).requests.length,1)
 assert.equal((await db.query('select * from storage.objects')).rows.length,1)
 assert.equal((await snapshot()).requests[0].private_address,'')
 await assert.rejects(()=>act('transition',{bookingId:ids.bookingId,nextStatus:'In progress'}),/Invalid/)
 await assert.rejects(()=>act('message',{conversationId:ids.conversationId,body:'Premature'}),/accepted/)
 await act('transition',{bookingId:ids.bookingId,nextStatus:'Discussing'})
 assert.equal((await snapshot()).requests[0].private_address,request.privateAddress)
 await act('message',{conversationId:ids.conversationId,body:'I can help tomorrow.'})
 assert.equal((await snapshot()).bookings[0].status,'Discussing')
 assert.equal((await snapshot()).workers[0].available,true)
 await assert.rejects(()=>act('transition',{bookingId:ids.bookingId,nextStatus:'In progress'}),/Invalid/)
 const terms={requestId:ids.requestId,amountPkr:1500,estimatedDuration:'One hour',note:'Labour',workScope:'Repair socket',serviceAddress:request.privateAddress,scheduledDate:'2099-01-01',scheduledWindow:'10 AM'}
 const first=await act('quote',terms)
 await as(customer)
 await act('decline_quote',{quotationId:first.id})
 assert.equal((await snapshot()).bookings[0].status,'Discussing')
 await as(worker)
 const quote=await act('quote',terms)
 const voice=worker+'/voice.webm'
 await db.query("insert into storage.objects(bucket_id,name) values('rr-voice-media',$1)",[voice])
 await act('message',{conversationId:ids.conversationId,body:'',audioUrl:voice,audioDurationSeconds:5})
 await as(other)
 assert.equal((await db.query("select * from storage.objects where bucket_id='rr-voice-media'")).rows.length,0)
 const second=await act('request',request)
 await as(worker)
 await act('transition',{bookingId:second.bookingId,nextStatus:'Discussing'})
 const secondQuote=await act('quote',{...terms,requestId:second.requestId})
 await as(customer)
 assert.equal((await db.query("select * from storage.objects where bucket_id='rr-voice-media'")).rows.length,1)
 await as(customer)
 assert.equal((await snapshot()).messages.filter(m=>!m.event_status).length,3)
 assert.ok((await snapshot()).messages.some(m=>m.event_status==='Quoted'))
 await act('accept_quote',{quotationId:quote.id})
 assert.equal((await snapshot()).workers[0].reserved,true)
 assert.equal((await snapshot()).workers[0].busy,false)
 await as(other)
 await assert.rejects(()=>act('accept_quote',{quotationId:secondQuote.id}),/unavailable/)
 await as(customer)
 await assert.rejects(()=>act('accept_quote',{quotationId:quote.id}),/not pending/)
 await assert.rejects(()=>act('transition',{bookingId:ids.bookingId,nextStatus:'In progress'}),/Invalid/)
 await as(worker)
 await act('transition',{bookingId:ids.bookingId,nextStatus:'In progress'})
 assert.equal((await snapshot()).workers[0].busy,true)
 await assert.rejects(()=>act('worker',{available:true}),/active job/)
 await as(other)
 await assert.rejects(()=>act('request',request),/currently working/)
 await as(customer)
 await assert.rejects(()=>act('transition',{bookingId:ids.bookingId,nextStatus:'Completed'}),/Invalid/)
 await as(worker)
 await act('transition',{bookingId:ids.bookingId,nextStatus:'Completed'})
 assert.equal((await snapshot()).workers[0].available,true)
 assert.equal((await snapshot()).workers[0].busy,false)
 await as(customer)
 await act('review',{bookingId:ids.bookingId,rating:5,comment:''})
 await assert.rejects(()=>act('review',{bookingId:ids.bookingId,rating:5,comment:'Duplicate'}),/duplicate key/)
 await act('block',{conversationId:ids.conversationId})
 await as(worker)
 await assert.rejects(()=>act('message',{conversationId:ids.conversationId,body:'blocked'}),/blocked/)
 await as(other)
 await assert.rejects(()=>act('deactivate'),/Close your open requests/)
 await act('transition',{bookingId:second.bookingId,nextStatus:'Cancelled'})
 await act('request_deletion')
 assert.ok((await snapshot()).profiles[0].deletion_requested_at)
 await assert.rejects(()=>act('request',request),/Reactivate/)
 await act('reactivate')
 assert.equal((await snapshot()).profiles[0].deactivated_at,null)
 await as(worker)
 await act('deactivate')
 await as(null)
 assert.equal((await snapshot()).workers.length,0)
 await as(worker)
 await act('reactivate')
 await as(admin)
 await act('admin_suspend',{userId:worker,suspended:true})
 await as(null)
 assert.equal((await snapshot()).workers.length,0)
 await as(worker)
 await assert.rejects(()=>act('worker',{available:true}),/Active account required/)
 console.log('PASS: isolated database permissions, auth signup profile, directory, booking lifecycle, private messaging, review uniqueness, suspension')
} finally {await db.close()}
