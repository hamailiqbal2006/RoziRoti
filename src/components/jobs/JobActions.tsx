import { CheckCircle2, Play, Check, MapPin } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../../context/useApp'
import { useDialog } from '../feedback/useDialog'
import type { Booking } from '../../types/domain'
export function JobActions({booking,compact=false}:{booking:Booking;compact?:boolean}){
 const {i18n,t}=useTranslation();const c=(en:string,u:string)=>i18n.language==='ur'?u:en
 const {currentUser,reviews,conversations,workerProfiles,transitionBookingStatus}=useApp()
 const [pending,setPending]=useState(false),[error,setError]=useState('')
 const {ask}=useDialog()
 const confirmAction=async(title:string,description:string,confirmLabel:string,next:Booking['status'],danger=false)=>{if(await ask({title,description,confirmLabel,danger}))void run(()=>transitionBookingStatus(booking.id,next))}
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
 {worker&&['Requested','Discussing','Quoted'].includes(booking.status)&&<button disabled={pending} onClick={()=>void confirmAction(c('Reject request?','درخواست مسترد کریں؟'),c('The customer will be notified.','صارف کو اطلاع دی جائے گی۔'),c('Reject request','درخواست مسترد کریں'),'Rejected',true)} className={secondary}>{c('Reject request','درخواست مسترد کریں')}</button>}
 {worker&&discussing&&<button disabled={pending||blocked||(booking.status!=='Confirmed'&&!available)} onClick={()=>void confirmAction(c('Ready to start?','کام شروع کریں؟'),c('You will be unavailable for other jobs until you mark this work done.','کام مکمل کرنے تک آپ دوسرے کاموں کے لیے دستیاب نہیں ہوں گے۔'),c('Start work now','اب کام شروع کریں'),'In progress')} className={btn}><Play className="size-4"/>{c('Start work','کام شروع کریں')}</button>}
 {worker&&booking.status==='In progress'&&<button disabled={pending} onClick={()=>void confirmAction(c('Work finished?','کام مکمل ہوگیا؟'),c('The customer will be asked to rate your service. You will be available again.','صارف ریٹنگ دے گا اور آپ دوبارہ دستیاب ہوں گے۔'),c('Confirm work done','کام مکمل کریں'),'Completed')} className="inline-flex items-center gap-2 rounded-xl bg-[#DBF86D] px-4 py-2.5 text-sm font-bold"><Check className="size-4"/>{c('Work done','کام مکمل')}</button>}
 {(customer||worker&&booking.status==='Confirmed')&&!['Completed','Cancelled','Rejected','In progress'].includes(booking.status)&&<button disabled={pending} onClick={()=>void confirmAction(c('Cancel request?','درخواست منسوخ کریں؟'),c('This request will be closed.','درخواست بند ہو جائے گی۔'),c('Cancel request','درخواست منسوخ کریں'),'Cancelled',true)} className={secondary}>{c('Cancel','منسوخ کریں')}</button>}
 {customer&&reviewed&&<p className="flex items-center gap-1 text-xs font-bold"><CheckCircle2 className="size-4 text-[#3044EE]"/>{c('Review recorded','ریٹنگ محفوظ')} · {reviewed.rating}/5</p>}
 </div></div>
 {worker&&discussing&&booking.status!=='Confirmed'&&!available&&<p className="mt-2 text-xs text-amber-700">{c('You are unavailable. Finish your active job or turn on availability first.','پہلے موجودہ کام مکمل کریں یا دستیابی آن کریں۔')}</p>}
 {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
 </div>
}
