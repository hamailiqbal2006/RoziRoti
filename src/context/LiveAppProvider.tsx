import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react'
import { useSessionActivity } from '../lib/sessionActivity'
import { getSupabaseClient } from '../lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import { DEFAULT_CATEGORIES, matchSupportedLocation, PAKISTAN_CITIES, getAreaById } from '../data/catalog'
import type { AuthIntent, Booking, ChatMessage, Conversation, LocationSelection, Profile, Quotation, Report, Review, ServiceCategory, ServiceRequest, WorkerProfile } from '../types/domain'
import { AppContext, type AppContextValue } from './useApp'
import { useTranslation } from 'react-i18next'

type Snapshot = {
  profiles: Profile[]
  categories: ServiceCategory[]
  workers: WorkerProfile[]
  requests: ServiceRequest[]
  quotations: Quotation[]
  bookings: Booking[]
  conversations: Conversation[]
  messages: ChatMessage[]
  reviews: Review[]
  reports: Report[]
}
const EMPTY: Snapshot = { profiles:[], categories:[], workers:[], requests:[], quotations:[], bookings:[], conversations:[], messages:[], reviews:[], reports:[] }
const LOCATION_KEY='roziroti.location.v1'
const INTENT_KEY='roziroti.auth.intent.v1'

// Database rows use snake_case; nested booking events/portfolio already use camelCase.
function camelize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(camelize)
  if (value && typeof value==='object') {
    return Object.fromEntries(Object.entries(value).map(([k,v])=>[k.replace(/_([a-z])/g,(_,x:string)=>x.toUpperCase()),camelize(v)]))
  }
  return value
}
function decodeSnapshot(raw: unknown): Snapshot {
  if (!raw || typeof raw!=='object') throw new Error('Invalid marketplace response')
  const decoded=camelize(raw) as Snapshot
  for (const key of Object.keys(EMPTY) as (keyof Snapshot)[]) {
    if (!Array.isArray(decoded[key])) throw new Error('Incomplete marketplace response: '+key)
  }
  return {
    ...decoded,
    categories:decoded.categories.map(c=>({...DEFAULT_CATEGORIES.find(d=>d.slug===c.slug), ...c, pluralName:c.name, sampleJobs:DEFAULT_CATEGORIES.find(d=>d.slug===c.slug)?.sampleJobs??[],panelTheme:DEFAULT_CATEGORIES.find(d=>d.slug===c.slug)?.panelTheme??'concrete'})),
    workers:decoded.workers.map(w=>({...w,isDemo:false})),
  }
}
const PUBLIC_MEDIA='rr-worker-media'
const PRIVATE_MEDIA='rr-private-media'
const VOICE_MEDIA='rr-voice-media'

async function uploadMedia(client:SupabaseClient,bucket:string,userId:string,input:string):Promise<string> {
  if(!input) return ''
  // Retain previously uploaded paths, not arbitrary third-party URLs.
  const marker='/storage/v1/object/public/'+bucket+'/'
  const path=input.includes(marker)?decodeURIComponent(input.split(marker)[1]):input
  if(path.startsWith(userId+'/')&&!path.includes('..')&&!path.includes('?')) return path
  const match=/^data:image\/(jpeg|png|webp);base64,([a-zA-Z0-9+/=]+)$/.exec(input)
  if(!match) throw new Error('Choose a JPEG, PNG or WebP image.')
  const raw=atob(match[2])
  if(raw.length>1572864)throw new Error('Image attachment must be under 1.5 MB.')
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
  const extension=match[1]==='jpeg'?'jpg':match[1]
  const objectPath=userId+'/'+crypto.randomUUID()+'.'+extension
  const {error}=await client.storage.from(bucket).upload(objectPath,new Blob([bytes],{type:'image/'+match[1]}),{contentType:'image/'+match[1],upsert:false})
  if(error)throw new Error(error.message)
  return objectPath
}

async function hydrateMedia(client:SupabaseClient,snapshot:Snapshot):Promise<Snapshot> {
  const publicUrl=(path?:string)=>path?client.storage.from(PUBLIC_MEDIA).getPublicUrl(path).data.publicUrl:undefined
  const paths=[...new Set([...snapshot.requests.flatMap(r=>r.attachmentUrls??[]),...snapshot.messages.flatMap(m=>m.attachmentUrl?[m.attachmentUrl]:[])])]
  const signed=new Map<string,string>()
  if(paths.length){
    const {data}=await client.storage.from(PRIVATE_MEDIA).createSignedUrls(paths,600)
    for(const item of data??[])if(item.path&&item.signedUrl)signed.set(item.path,item.signedUrl)
  }
  const voicePaths=[...new Set(snapshot.messages.flatMap(m=>m.audioUrl?[m.audioUrl]:[]))]
  const voiceSigned=new Map<string,string>()
  if(voicePaths.length){const {data}=await client.storage.from(VOICE_MEDIA).createSignedUrls(voicePaths,600);for(const item of data??[])if(item.path&&item.signedUrl)voiceSigned.set(item.path,item.signedUrl)}
  return {...snapshot,
    profiles:snapshot.profiles.map(p=>({...p,avatarUrl:publicUrl(p.avatarUrl)})),
    workers:snapshot.workers.map(w=>({...w,avatarUrl:publicUrl(w.avatarUrl),portfolio:w.portfolio.map(p=>({...p,imageUrl:publicUrl(p.imageUrl)}))})),
    requests:snapshot.requests.map(r=>({...r,attachmentUrls:r.attachmentUrls.flatMap(p=>signed.get(p)?[signed.get(p)!]:[])})),
    messages:snapshot.messages.map(m=>({...m,attachmentUrl:m.attachmentUrl?signed.get(m.attachmentUrl):undefined,audioUrl:m.audioUrl?voiceSigned.get(m.audioUrl):undefined})),
  }
}
function savedLocation(): LocationSelection {
  try {
    const saved=JSON.parse(localStorage.getItem(LOCATION_KEY)||'null') as LocationSelection|null
    if(saved && PAKISTAN_CITIES.some(c=>c.id===saved.cityId) && (!saved.areaId||getAreaById(saved.areaId)?.cityId===saved.cityId)) {
      return {cityId:saved.cityId,areaId:saved.areaId,source:saved.source}
    }
  } catch { /* no storage */ }
  return {cityId:PAKISTAN_CITIES[0].id,areaId:null,source:'manual'}
}
function savedIntent(): AuthIntent|null {
  try {
    const value=JSON.parse(sessionStorage.getItem(INTENT_KEY)||'null') as AuthIntent|null
    if(value?.redirectTo?.startsWith('/')&&!value.redirectTo.startsWith('//')) return value
  } catch { /* no storage */ }
  return null
}
function need<T extends {id:string}>(list:T[], id:unknown):T {
  const item=list.find(v=>v.id===id)
  if(!item) throw new Error('Changes saved, but the latest record could not be loaded. Refresh before retrying.')
  return item
}
type ActionResult={id?:string;requestId?:string;bookingId?:string;conversationId?:string}

export function LiveAppProvider({children}:PropsWithChildren) {
  const {i18n}=useTranslation()
  const ur=i18n.language==='ur'
  const supabase=getSupabaseClient()
  const [data,setData]=useState<Snapshot>(EMPTY)
  const [uid,setUid]=useState<string|null>(null)
  useSessionActivity(supabase,uid)
  const uidRef=useRef<string|null>(null)
  const generation=useRef(0)
  const sequence=useRef(0)
  const [isLoadingAuth,setLoading]=useState(true)
  const [isSigningOut,setSigningOut]=useState(false)
  const [error,setError]=useState<string|null>(null)
  const [location,setLocationState]=useState(savedLocation)
  const [locationStatus,setLocationStatus]=useState<AppContextValue['locationStatus']>('idle')
  const [authIntent,setIntent]=useState(savedIntent)
  const authIntentRef=useRef(authIntent)

  const refresh=useCallback(async ()=>{
    const g=generation.current, revision=++sequence.current
    const result=await supabase.rpc('rr_snapshot')
    if(result.error) throw new Error(result.error.message)
    const snapshot=await hydrateMedia(supabase,decodeSnapshot(result.data))
    if(g===generation.current && revision===sequence.current) {
      setData(snapshot);setError(null)
    }
    return snapshot
  },[supabase])
  const showError=useCallback((err:unknown)=>{
    setError(err instanceof Error?err.message:String(err))
  },[])
  const syncIdentity=useCallback((id:string|null)=>{
    if(uidRef.current!==id) {
      uidRef.current=id;generation.current++;sequence.current++;setData(EMPTY);setUid(id)
    }
  },[])
  useEffect(()=>{
    let mounted=true
    const {data:listener}=supabase.auth.onAuthStateChange((event,session)=>{
      if(!mounted)return
      if(session&&(event==='PASSWORD_RECOVERY'||(event==='SIGNED_IN'&&!uidRef.current))){try{localStorage.setItem('rr_activity_'+session.user.id,String(Date.now()))}catch{/* unavailable */}}
      syncIdentity(session?.user.id??null)
      // Run database work outside the auth lock.
      window.setTimeout(()=>{if(mounted)void refresh().catch(showError).finally(()=>{if(mounted)setLoading(false)})},0)
    })
    void supabase.auth.getSession().then(({data:session,error:e})=>{
      if(!mounted)return
      if(e)throw e
      syncIdentity(session.session?.user.id??null)
      return refresh()
    }).catch(showError).finally(()=>{if(mounted)setLoading(false)})
    return ()=>{mounted=false;listener.subscription.unsubscribe()}
  },[supabase,syncIdentity,refresh,showError])

  useEffect(()=>{
    let timeout:ReturnType<typeof setTimeout>|undefined
    const reload=()=>{
      clearTimeout(timeout)
      timeout=setTimeout(()=>void refresh().catch(showError),250)
    }
    const channel=supabase.channel('rr-marketplace-'+(uid??'guest'))
      .on('postgres_changes',{event:'*',schema:'public'},reload)
      .subscribe()
    // Reconnect and deletes not delivered by RLS still reconcile via polling.
    const poll=setInterval(reload,12000)
    window.addEventListener('focus',reload)
    return ()=>{clearTimeout(timeout);clearInterval(poll);window.removeEventListener('focus',reload);void supabase.removeChannel(channel)}
  },[supabase,uid,refresh,showError])

  const currentUser=data.profiles.find(p=>p.id===uid)??null
  const currentWorkerProfile=data.workers.find(w=>w.userId===uid)??null
  const setLocation=useCallback((next:LocationSelection)=>{
    const clean={cityId:next.cityId,areaId:next.areaId,source:next.source}
    setLocationState(clean)
    try{localStorage.setItem(LOCATION_KEY,JSON.stringify(clean))}catch{/* no storage */}
  },[])
  const detectBrowserLocation=useCallback(async()=>{
    if(!navigator.geolocation){setLocationStatus('unavailable');return}
    setLocationStatus('detecting')
    await new Promise<void>(resolve=>navigator.geolocation.getCurrentPosition(pos=>{
      const match=matchSupportedLocation(pos.coords.latitude,pos.coords.longitude,pos.coords.accuracy)
      if(match){setLocation(match);setLocationStatus('detected')}else setLocationStatus('unavailable')
      resolve()
    },err=>{setLocationStatus(err.code===1?'denied':'unavailable');resolve()},{enableHighAccuracy:true,timeout:15000,maximumAge:30000}))
  },[setLocation])
  const setAuthIntent=useCallback((intent:AuthIntent|null)=>{
    authIntentRef.current=intent;setIntent(intent)
    try{if(intent)sessionStorage.setItem(INTENT_KEY,JSON.stringify(intent));else sessionStorage.removeItem(INTENT_KEY)}catch{/* no storage */}
  },[])
  const consumeAuthIntent=useCallback(()=>{const old=authIntentRef.current;setAuthIntent(null);return old},[setAuthIntent])

  const mutate=useCallback(async(op:string,payload:Record<string,unknown>)=>{
    const {data:result,error:e}=await supabase.rpc('rr_action',{op,payload})
    if(e)throw new Error(e.message)
    const snapshot=await refresh()
    return {result:(result??{}) as ActionResult,snapshot}
  },[supabase,refresh])
  const fetchUser=useCallback(async(id:string)=>{
    syncIdentity(id)
    const snapshot=await refresh()
    const user=snapshot.profiles.find(p=>p.id===id)
    if(!user||user.suspended){await supabase.auth.signOut();throw new Error('Account unavailable or suspended.')}
    setSigningOut(false);setLoading(false)
    return user
  },[refresh,syncIdentity,supabase])

  // All live mutations are backend-authorized. No demoStore or session-id localStorage.
  const value:AppContextValue=useMemo(()=>({
    isDemoMode:false,isLoadingAuth,isSigningOut,currentUser,currentWorkerProfile,
    location,locationStatus,setLocation,detectBrowserLocation,authIntent,setAuthIntent,consumeAuthIntent,
    categories:data.categories,workerProfiles:data.workers,allProfiles:data.profiles,
    requests:data.requests,quotations:data.quotations,bookings:data.bookings,
    conversations:data.conversations,messages:data.messages,reviews:data.reviews,reports:data.reports,
    signIn:async(email,password,captchaToken)=>{
      const {data:auth,error:e}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password,options:{captchaToken}})
      if(e||!auth.user)throw new Error(e?.message??'Sign in failed')
      return {user:await fetchUser(auth.user.id)}
    },
    signUp:async(input)=>{
      const {data:auth,error:e}=await supabase.auth.signUp({email:input.email.trim().toLowerCase(),password:input.password,options:{
        emailRedirectTo:window.location.origin+'/auth/sign-in',captchaToken:input.captchaToken,
        data:{full_name:input.fullName.trim(),role:input.role,phone:input.phone,city_id:input.cityId,area_id:input.areaId,text_first:input.textFirst===true}
      }})
      if(e||!auth.user)throw new Error(e?.message??'Account creation failed')
      if(!auth.session) return {user:{id:auth.user.id,role:input.role,fullName:input.fullName,email:input.email,suspended:false,createdAt:auth.user.created_at},requiresEmailConfirmation:true}
      return {user:await fetchUser(auth.user.id)}
    },
    signOut:async()=>{
      setSigningOut(true)
      const {error:e}=await supabase.auth.signOut()
      if(e){setSigningOut(false);throw new Error(e.message)}
      syncIdentity(null);setAuthIntent(null);await refresh().catch(showError)
    },
    requestPasswordReset:async(email,captchaToken)=>{
      const {error:e}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:window.location.origin+'/auth/reset-password',captchaToken})
      if(e)throw new Error(e.message)
      return {message:ur?'اگر اکاؤنٹ موجود ہے تو پاس ورڈ تبدیل کرنے کا لنک بھیج دیا گیا ہے۔':'If an account exists, password reset instructions have been sent.'}
    },
    setAccountLifecycle:async(op)=>{await mutate(op,{})},
    updateOwnProfile:async(patch)=>{
      const next={...patch}
      if(patch.avatarUrl){if(!uid)throw new Error('Authentication required');next.avatarUrl=await uploadMedia(supabase,PUBLIC_MEDIA,uid,patch.avatarUrl)}
      const {error:writeError}=await supabase.rpc('rr_action',{op:'profile',payload:next})
      if(writeError)throw new Error(writeError.message)
      await refresh().catch(showError)
    },
    upsertWorkerProfile:async(patch)=>{
      const next={...patch}
      if(patch.portfolio){if(!uid)throw new Error('Authentication required');next.portfolio=await Promise.all(patch.portfolio.map(async p=>({...p,imageUrl:p.imageUrl?await uploadMedia(supabase,PUBLIC_MEDIA,uid,p.imageUrl):undefined})))}
      const {error:writeError}=await supabase.rpc('rr_action',{op:'worker',payload:next})
      if(writeError)throw new Error(writeError.message)
      await refresh().catch(showError)
    },
    toggleWorkerAvailability:async(available)=>{await mutate('worker',{available})},
    createServiceRequest:async(input)=>{
      if(!uid)throw new Error('Authentication required')
      const attachmentUrls=await Promise.all((input.attachmentUrls??[]).map(image=>uploadMedia(supabase,PRIVATE_MEDIA,uid,image)))
      const {result,snapshot}=await mutate('request',{...input,attachmentUrls})
      return {request:need(snapshot.requests,result.requestId),booking:need(snapshot.bookings,result.bookingId),conversation:need(snapshot.conversations,result.conversationId)}
    },
    submitQuotation:async(input)=>{const {result,snapshot}=await mutate('quote',{...input,amountPkr:Math.round(input.amountPkr)});return need(snapshot.quotations,result.id)},
    declineRequest:async(requestId,note)=>{await mutate('decline_request',{requestId,note})},
    acceptQuotation:async(quotationId)=>{const {result,snapshot}=await mutate('accept_quote',{quotationId});return need(snapshot.bookings,result.id)},
    declineQuotation:async(quotationId)=>{await mutate('decline_quote',{quotationId})},
    transitionBookingStatus:async(bookingId,nextStatus,note)=>{const {result,snapshot}=await mutate('transition',{bookingId,nextStatus,note});return need(snapshot.bookings,result.id)},
    ensureConversationWithWorker:async(workerId)=>{const {result,snapshot}=await mutate('conversation',{workerId});return need(snapshot.conversations,result.id)},
    sendMessage:async(conversationId,body,attachmentUrl,voice)=>{
      if(!uid)throw new Error('Authentication required')
      const path=attachmentUrl?await uploadMedia(supabase,PRIVATE_MEDIA,uid,attachmentUrl):undefined
      let audioUrl:string|undefined
      if(voice){const type=voice.blob.type.split(';')[0];const ext:Record<string,string>={'audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3','audio/wav':'wav'};if(!ext[type]||voice.blob.size>4194304||voice.duration<1||voice.duration>90||path)throw new Error('Invalid voice note.');audioUrl=uid+'/'+crypto.randomUUID()+'.'+ext[type];const {error}=await supabase.storage.from(VOICE_MEDIA).upload(audioUrl,new Blob([voice.blob],{type}),{contentType:type,upsert:false});if(error)throw new Error(error.message)}
      const {data:result,error:sendError}=await supabase.rpc('rr_action',{op:'message',payload:{conversationId,body,attachmentUrl:path,audioUrl,audioDurationSeconds:voice?.duration}})
      if(sendError)throw new Error(sendError.message)
      const id=(result as ActionResult)?.id
      if(!id)throw new Error('Message confirmation unavailable.')
      const snapshot=await refresh().catch(e=>{showError(e);return null})
      return snapshot?.messages.find(m=>m.id===id)??{id,conversationId,senderId:uid,senderName:currentUser?.fullName??'',body:body.trim(),readBy:[uid],createdAt:new Date().toISOString()}
    },
    markConversationRead:(conversationId)=>{
      if(currentUser&&data.messages.some(m=>m.conversationId===conversationId&&!m.readBy.includes(currentUser.id)))void mutate('read',{conversationId}).catch(showError)
    },
    toggleBlockConversation:(conversationId)=>{void mutate('block',{conversationId}).catch(showError)},
    submitReport:async(targetUserId,reason,details,conversationId)=>{const {result,snapshot}=await mutate('report',{targetUserId,reason,details,conversationId});return need(snapshot.reports,result.id)},
    submitReview:async(bookingId,rating,comment)=>{const {result,snapshot}=await mutate('review',{bookingId,rating,comment});return need(snapshot.reviews,result.id)},
    adminVerifyWorker:async(workerId,status)=>{await mutate('admin_verify',{workerId,status})},
    adminToggleSuspend:async(userId,suspended)=>{await mutate('admin_suspend',{userId,suspended})},
    adminToggleCategory:async(categoryId,active)=>{await mutate('admin_category',{categoryId,active})},
    adminAddCategory:async(name,headline,description)=>{await mutate('admin_add_category',{name,headline,description})},
    adminResolveReport:async(reportId,status)=>{await mutate('admin_report',{reportId,status})},
    resetDemoData:()=>{},
  }),[uid,isLoadingAuth,isSigningOut,currentUser,currentWorkerProfile,location,locationStatus,setLocation,detectBrowserLocation,authIntent,setAuthIntent,consumeAuthIntent,data,supabase,fetchUser,syncIdentity,refresh,showError,mutate,ur])

  return <AppContext.Provider value={value}>
    {error&&<div role="alert" className="fixed bottom-4 inset-x-4 z-[90] mx-auto max-w-xl rounded-2xl bg-[#161822] p-4 text-white shadow-xl">
      <p className="text-sm font-semibold">{ur?'سرور سے رابطہ نہیں ہو سکا۔':'Unable to refresh live marketplace data.'}</p>
      <p className="mt-1 text-xs">{ur?'کنکشن چیک کریں۔':'Check your connection and try again.'}</p>
      <button type="button" className="mt-2 rounded-full bg-[#DBF86D] px-4 py-2 text-[#161822]" onClick={()=>void refresh().catch(showError)}>{ur?'دوبارہ کوشش کریں':'Retry'}</button>
    </div>}
    {children}
  </AppContext.Provider>
}
