import { ArrowLeft, MessageCircle, MapPin, Star } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { coversArea, getAreasForCity, getCityById } from '../data/catalog'
import { formatPkr, getInitials } from '../lib/formatting'

export function NewRequestPage() {
 const {t,i18n}=useTranslation();const ur=i18n.language==='ur'
 const c=(en:string,u:string)=>ur?u:en
 const {currentUser,workerProfiles,location,categories,createServiceRequest,requests,conversations,reviews}=useApp()
 const [params]=useSearchParams();const navigate=useNavigate()
 const worker=workerProfiles.find(w=>w.userId===params.get('worker'))
 const cityId=worker?.cityId??location.cityId
 const areas=getAreasForCity(cityId).filter(a=>worker&&coversArea(worker,cityId,a.id))
 const [areaId,setArea]=useState(areas.find(a=>a.id===location.areaId)?.id??areas[0]?.id??'')
 const [category,setCategory]=useState(worker?.categorySlugs[0]??'')
 const [address,setAddress]=useState('')
 const [message,setMessage]=useState('')
 const [sending,setSending]=useState(false);const [error,setError]=useState('')
 const open=requests.find(r=>r.workerId===worker?.userId&&r.customerId===currentUser?.id&&!['Completed','Cancelled','Rejected'].includes(r.status))
 const thread=conversations.find(x=>x.requestId===open?.id)
 const ratings=reviews.filter(r=>r.workerId===worker?.userId)
 const submit=async(e:FormEvent)=>{
   e.preventDefault();if(!worker||sending||!worker.available||open)return
   if(message.trim().length<10){setError(c('Tell the worker what you need in a short message.','کام کی مختصر تفصیل لکھیں۔'));return}
   setSending(true);setError('')
   try{
     const {conversation}=await createServiceRequest({workerId:worker.userId,categorySlug:category,title:categories.find(x=>x.slug===category)?.name??'Service request',description:message.trim(),cityId,areaId,privateAddress:address.trim(),preferredDate:new Date().toISOString().slice(0,10),preferredWindow:'Discuss in chat'})
     navigate('/messages/'+conversation.id,{replace:true})
   }catch(e){setError(e instanceof Error?e.message:c('Could not send request.','درخواست نہیں بھیجی جا سکی۔'))}finally{setSending(false)}
 }
 return <div className="min-h-dvh bg-[#F6F6F1]"><SiteHeader/><main className="mx-auto max-w-3xl px-4 pt-28 pb-12">
 <Link to={worker?'/pros/'+worker.userId:'/marketplace'} className="inline-flex items-center gap-2 font-bold text-sm"><ArrowLeft className="h-4 w-4"/>{c('Back to worker','کارکن کے پاس واپس')}</Link>
 <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">{c('Start a conversation.','بات چیت شروع کریں۔')}</h1>
 {!worker?<p className="mt-6">{c('Choose a worker from the directory.','فہرست سے کارکن منتخب کریں۔')}</p>:<>
 <div className="mt-6 flex items-center gap-4 rounded-3xl bg-[#3044EE] p-5 text-white sm:p-7">
 <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#DBF86D] text-xl font-bold text-[#161822]">{worker.avatarUrl?<img src={worker.avatarUrl} className="size-full rounded-2xl object-cover" alt=""/>:getInitials(worker.fullName)}</div>
 <div className="min-w-0"><h2 className="font-display text-xl font-bold break-words">{worker.fullName}</h2><p className="text-sm text-white/90">{worker.profession}</p><p className="mt-2 flex flex-wrap items-center gap-2 text-xs"><Star className="size-4 fill-[#DBF86D] text-[#DBF86D]"/>{ratings.length?((ratings.reduce((sum,r)=>sum+r.rating,0)/ratings.length).toFixed(1)+' ('+ratings.length+')'):c('New worker','نیا کارکن')} · {worker.startingPricePkr?c('From ','ابتدائی قیمت ')+formatPkr(worker.startingPricePkr):c('Price discussed in chat','قیمت چیٹ میں طے کریں')}</p></div>
 </div>
 {open?<div className="mt-4 rounded-3xl border border-[#DCDDD5] bg-white p-6"><p>{c('You already have an open request with this worker.','اس کارکن کے ساتھ آپ کی درخواست پہلے سے موجود ہے۔')}</p><Link className="mt-4 inline-flex rounded-full bg-[#3044EE] px-5 py-3 text-white font-bold" to={thread?'/messages/'+thread.id:'/messages'}>{c('Open conversation','بات چیت کھولیں')}</Link></div>:!worker.available?<p className="mt-5 rounded-2xl bg-white p-5 font-bold">{worker.busy?c('Working right now. Try again when work is done.','فی الحال کام میں مصروف ہیں۔'):c('Not available right now.','ابھی دستیاب نہیں۔')}</p>:
 <form onSubmit={e=>void submit(e)} className="mt-4 space-y-5 rounded-3xl border border-[#DCDDD5] bg-white p-5 sm:p-8">
 <div className="flex items-center gap-2 text-sm font-bold text-[#3044EE]"><MapPin className="size-4"/>{t('cities.'+cityId,{defaultValue:getCityById(cityId)?.name??cityId})}</div>
 <div className="grid gap-4 sm:grid-cols-2">
 <label className="grid gap-2 font-bold text-sm">{c('Type of work','کام کی قسم')}<select value={category} onChange={e=>setCategory(e.target.value)} className="min-h-12 rounded-xl border border-[#DCDDD5] px-3">{worker.categorySlugs.map(s=><option key={s} value={s}>{t('categories.'+s,{defaultValue:s})}</option>)}</select></label>
 <label className="grid gap-2 font-bold text-sm">{c('Your area','آپ کا علاقہ')}<select required value={areaId} onChange={e=>setArea(e.target.value)} className="min-h-12 rounded-xl border border-[#DCDDD5] px-3">{areas.map(a=><option key={a.id} value={a.id}>{a.id.endsWith(':other')?c('Other / unlisted area','دیگر علاقہ'):t('areas.'+a.id,{defaultValue:a.name})}</option>)}</select></label>
 </div>
 <label className="grid gap-2 font-bold">{c('What do you need help with?','آپ کو کس کام میں مدد چاہیے؟')}<textarea required minLength={10} maxLength={1800} rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder={c('Hi! I need four ceiling fans replaced. Are you free today?','السلام علیکم، چار پنکھے تبدیل کروانے ہیں۔ کیا آج وقت ہے؟')} className="rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-4 font-normal"/></label>
 <label className="grid gap-2 font-bold text-sm">{c("Custom location / landmark","مکمل جگہ یا قریبی نشانی")}<input value={address} onChange={e=>setAddress(e.target.value)} maxLength={300} placeholder={c("Street, house or nearby landmark","گلی، گھر یا قریبی نشانی")} className="min-h-12 rounded-xl border border-[#DCDDD5] px-3 font-normal"/><small className="font-normal text-[#686A73]">{c("Private until the worker accepts your request. You can agree the exact address in chat.","کارکن کے درخواست قبول کرنے تک یہ پتہ نجی ہے۔")}</small></label><p className="text-sm text-[#686A73]">{c('Discuss the price, time and location in chat. Sending this request does not hire the worker.','قیمت، وقت اور جگہ چیٹ میں طے کریں۔ درخواست بھیجنے سے کام منظور نہیں ہوتا۔')}</p>
 {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
 <button disabled={sending||!areaId||!category} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3044EE] font-bold text-white disabled:opacity-50"><MessageCircle className="size-5"/>{sending?c('Sending…','بھیج رہے ہیں…'):c('Send work request','کام کی درخواست بھیجیں')}</button>
 </form>}</>}
 </main></div>
}
