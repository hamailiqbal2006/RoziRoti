import { CheckCircle2, Star, Play, Check, MapPin, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../../context/useApp'
import type { Booking } from '../../types/domain'
export function JobActions({booking,compact=false}:{booking:Booking;compact?:boolean}){
 const {i18n,t}=useTranslation();const c=(en:string,u:string)=>i18n.language==='ur'?u:en
 const {currentUser,reviews,conversations,workerProfiles,transitionBookingStatus,submitReview}=useApp()
 const [pending,setPending]=useState(false),[error,setError]=useState(''),[rating,setRating]=useState(0),[comment,setComment]=useState(''),[reviewOpen,setReviewOpen]=useState(false)
 const worker=currentUser?.id===booking.workerId,customer=currentUser?.id===booking.customerId
 const reviewed=reviews.find(r=>r.bookingId===booking.id)
 const blocked=!!conversations.find(x=>x.bookingId===booking.id)?.blockedBy.length
 const available=workerProfiles.find(w=>w.userId===booking.workerId)?.available
 const run=async(action:()=>Promise<unknown>)=>{setPending(true);setError('');try{await action()}catch(e){setError(e instanceof Error?e.message:c('Try again.','دوبارہ کوشش کریں۔'))}finally{setPending(false)}}
 const discussing=['Discussing','Quoted','Confirmed'].includes(booking.status)
 const label=discussing?c('Discussing','بات چیت'):t('booking.statuses.'+booking.status,{defaultValue:booking.status})
 const btn='inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3044EE] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40'
 const secondary='rounded-xl border border-[#DCDDD5] bg-white px-3 py-2.5 text-xs font-bold disabled:opacity-40'
 return <div className={compact?'px-3 py-3 sm:px-5':'rounded-2xl border border-[#DCDDD5] bg-white p-6'}>
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${booking.status==='Completed'?'bg-[#DBF86D]':booking.status==='In progress'?'bg-[#E5E8FF] text-[#3044EE]':'bg-[#F0F0EA]'}`}><span className={`size-1.5 rounded-full ${booking.status==='In progress'?'bg-[#3044EE]':'bg-[#6C7065]'}`}/>{label}</span><span className="text-sm font-bold truncate">{booking.title}</span></div>
 {booking.privateAddress&&(!worker||!['Requested','Rejected','Cancelled'].includes(booking.status))&&<p className="mt-1 flex items-center gap-1 text-xs text-[#686A73]"><MapPin className="size-3.5 shrink-0"/><span className="break-words">{booking.privateAddress}</span></p>}
 {booking.status==='Requested'&&<p className="mt-1 text-xs text-[#686A73]">{worker?c('Accept to open chat.','چیٹ شروع کرنے کے لیے قبول کریں۔'):c('Waiting for the worker to accept.','کارکن کی منظوری کا انتظار ہے۔')}</p>}
 </div>
 <div className="flex flex-wrap items-center gap-2">
 {worker&&booking.status==='Requested'&&<button disabled={pending||blocked} onClick={()=>void run(()=>transitionBookingStatus(booking.id,'Discussing'))} className={btn}>{c('Accept & chat','قبول کریں اور بات کریں')}</button>}
 {worker&&['Requested','Discussing','Quoted'].includes(booking.status)&&<button disabled={pending} onClick={()=>{if(window.confirm(c('Reject this request?','درخواست مسترد کریں؟')))void run(()=>transitionBookingStatus(booking.id,'Rejected'))}} className={secondary}>{c('Reject request','درخواست مسترد کریں')}</button>}
 {worker&&discussing&&<button disabled={pending||blocked||(booking.status!=='Confirmed'&&!available)} onClick={()=>{if(window.confirm(c('Start work now? You will be unavailable for other jobs.','کام شروع کریں؟ آپ دوسرے کاموں کے لیے دستیاب نہیں ہوں گے۔')))void run(()=>transitionBookingStatus(booking.id,'In progress'))}} className={btn}><Play className="size-4"/>{c('Start work','کام شروع کریں')}</button>}
 {worker&&booking.status==='In progress'&&<button disabled={pending} onClick={()=>{if(window.confirm(c('Mark the work as done?','کام مکمل ہوگیا؟')))void run(()=>transitionBookingStatus(booking.id,'Completed'))}} className="inline-flex items-center gap-2 rounded-xl bg-[#DBF86D] px-4 py-2.5 text-sm font-bold"><Check className="size-4"/>{c('Work done','کام مکمل')}</button>}
 {(customer||worker&&booking.status==='Confirmed')&&!['Completed','Cancelled','Rejected','In progress'].includes(booking.status)&&<button disabled={pending} onClick={()=>{if(window.confirm(c('Cancel this request?','درخواست منسوخ کریں؟')))void run(()=>transitionBookingStatus(booking.id,'Cancelled'))}} className={secondary}>{c('Cancel','منسوخ کریں')}</button>}
 {customer&&booking.status==='Completed'&&!reviewed&&compact&&<button className={btn} onClick={()=>setReviewOpen(v=>!v)}><Star className="size-4"/>{c('Rate service','ریٹنگ دیں')}</button>}
 {customer&&reviewed&&<p className="flex items-center gap-1 text-xs font-bold"><CheckCircle2 className="size-4 text-[#3044EE]"/>{c('Review recorded','ریٹنگ محفوظ')} · {reviewed.rating}/5</p>}
 </div></div>
 {worker&&discussing&&booking.status!=='Confirmed'&&!available&&<p className="mt-2 text-xs text-amber-700">{c('You are unavailable. Finish your active job or turn on availability first.','پہلے موجودہ کام مکمل کریں یا دستیابی آن کریں۔')}</p>}
 {customer&&booking.status==='Completed'&&!reviewed&&(!compact||reviewOpen)&&<div className="mt-3 border-t border-[#E7E8E1] pt-3"><div className="flex items-center justify-between"><p className="font-bold">{c('How was the service?','کام کیسا رہا؟')}</p>{compact&&<button type="button" aria-label={c('Close review','بند کریں')} onClick={()=>setReviewOpen(false)}><X className="size-4"/></button>}</div><div className="mt-2 flex gap-1">{[1,2,3,4,5].map(n=><button key={n} aria-label={c(n+' stars',n+' ستارے')} aria-pressed={rating===n} onClick={()=>setRating(n)} className="grid size-10 place-items-center rounded-xl"><Star className={`size-7 ${rating>=n?'fill-[#DBF86D] text-[#161822]':'text-[#AAA]'}`}/></button>)}</div><textarea aria-label={c('Your feedback','آپ کی رائے')} placeholder={c('Optional feedback','اختیاری رائے')} value={comment} maxLength={1000} onChange={e=>setComment(e.target.value)} rows={1} className="mt-2 w-full rounded-xl border p-2 text-sm"/><button disabled={pending||!rating} className={btn} onClick={()=>void run(()=>submitReview(booking.id,rating,comment))}>{c('Submit review','ریٹنگ دیں')}</button></div>}
 {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
 </div>
}
