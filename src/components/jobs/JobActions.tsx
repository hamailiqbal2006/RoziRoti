import { CheckCircle2, Star } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import type { Booking } from '../../types/domain'
export function JobActions({booking,compact=false}:{booking:Booking;compact?:boolean}){
 const {i18n,t}=useTranslation();const ur=i18n.language==='ur';const c=(en:string,u:string)=>ur?u:en
 const {currentUser,workerProfiles,reviews,conversations,messages,requests,transitionBookingStatus,submitReview}=useApp()
 const [pending,setPending]=useState(false);const [error,setError]=useState('');const [rating,setRating]=useState(0);const [comment,setComment]=useState('')
 const worker=currentUser?.id===booking.workerId,customer=currentUser?.id===booking.customerId
 const reviewed=reviews.find(r=>r.bookingId===booking.id)
 const profile=workerProfiles.find(w=>w.userId===booking.workerId)
 const conversation=conversations.find(x=>x.bookingId===booking.id)
 const request=requests.find(r=>r.id===booking.requestId)
 const replied=messages.some(m=>m.conversationId===conversation?.id&&m.senderId===booking.workerId&&m.createdAt>=(request?.createdAt??booking.createdAt))
 const discussing=['Requested','Quoted'].includes(booking.status)
 const blocked=!!conversation?.blockedBy.length
 const run=async(action:()=>Promise<unknown>)=>{setPending(true);setError('');try{await action()}catch(e){setError(e instanceof Error?e.message:c('Try again.','دوبارہ کوشش کریں۔'))}finally{setPending(false)}}
 const label=discussing?c('Awaiting worker approval','کارکن کی منظوری باقی ہے'):booking.status==='In progress'?c('Working right now','کام جاری ہے'):t('booking.statuses.'+booking.status,{defaultValue:booking.status})
 return <div className={`rounded-2xl border border-[#DCDDD5] bg-white ${compact?'p-3':'p-6'}`}>
 <div className="flex flex-wrap items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${booking.status==='Completed'?'bg-[#DBF86D]':booking.status==='In progress'?'bg-[#3044EE] text-white':'bg-[#F6F6F1]'}`}>{label}</span>{compact&&<Link to={'/bookings/'+booking.id} className="text-xs font-bold text-[#3044EE]">{c('Details','تفصیل')}</Link>}</div>
 {discussing&&<p className="mt-2 text-xs text-[#686A73]">{worker?c('Discuss the work and price first, then approve.','کام اور قیمت طے کریں، پھر منظور کریں۔'):c('Chat about the work. You have not hired anyone yet.','کام کے بارے میں بات کریں، ابھی کام منظور نہیں ہوا۔')}</p>}
 <div className="mt-2 flex flex-wrap gap-2">
 {worker&&(discussing||booking.status==='Confirmed')&&<button disabled={pending||blocked||(discussing&&(!replied||!profile?.available))} onClick={()=>void run(()=>transitionBookingStatus(booking.id,'In progress', 'Worker approved the request.'))} className="rounded-full bg-[#3044EE] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">{c('Approve & start work','منظور کریں اور کام شروع کریں')}</button>}
 {worker&&booking.status==='In progress'&&<button disabled={pending} onClick={()=>void run(()=>transitionBookingStatus(booking.id,'Completed','Worker marked work done.'))} className="rounded-full bg-[#DBF86D] px-5 py-2.5 text-sm font-bold">{c('Work done','کام مکمل')}</button>}
 {(worker||customer)&&!['Completed','Cancelled'].includes(booking.status)&&<button disabled={pending} onClick={()=>{if(window.confirm(c('Cancel this request?','درخواست منسوخ کریں؟')))void run(()=>transitionBookingStatus(booking.id,'Cancelled'))}} className="rounded-full border px-4 py-2 text-sm font-bold">{worker&&discussing?c('Decline','مسترد کریں'):c('Cancel','منسوخ کریں')}</button>}
 </div>
 {worker&&discussing&&!replied&&<p className="mt-2 text-xs text-[#686A73]">{c('Send a reply in chat to enable approval.','منظوری کے لیے پہلے چیٹ میں جواب دیں۔')}</p>}
 {customer&&booking.status==='Completed'&&(reviewed?<p className="mt-3 flex items-center gap-2 font-bold text-sm"><CheckCircle2 className="size-4 text-[#3044EE]"/>{c('Review recorded','ریٹنگ محفوظ ہوگئی')} · {reviewed.rating}/5</p>:<div className="mt-3"><p className="font-bold">{c('How was the service?','کام کیسا رہا؟')}</p><div className="mt-2 flex gap-1">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={c(n+' stars',n+' ستارے')} aria-pressed={rating===n} onClick={()=>setRating(n)} className="grid size-11 place-items-center rounded-xl hover:bg-[#F6F6F1]"><Star className={`size-7 ${rating>=n?'fill-[#DBF86D] text-[#161822]':'text-[#AAA]'}`}/></button>)}</div><textarea aria-label={c('Your feedback','آپ کی رائے')} placeholder={c('Optional feedback','اختیاری رائے')} value={comment} maxLength={1000} onChange={e=>setComment(e.target.value)} rows={compact?1:3} className="mt-2 w-full rounded-xl border p-3 text-sm"/><button disabled={pending||!rating} className="mt-2 rounded-full bg-[#3044EE] px-5 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={()=>void run(()=>submitReview(booking.id,rating,comment))}>{c('Submit review','ریٹنگ دیں')}</button></div>)}
 {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
 </div>
}
