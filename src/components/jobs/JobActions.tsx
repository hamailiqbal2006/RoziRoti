import { CheckCircle2, Star } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import type { Booking } from '../../types/domain'
export function JobActions({booking,compact=false}:{booking:Booking;compact?:boolean}){
 const {i18n,t}=useTranslation();const ur=i18n.language==='ur';const c=(en:string,u:string)=>ur?u:en
 const {currentUser,reviews,conversations,requests,quotations,submitQuotation,acceptQuotation,declineQuotation,transitionBookingStatus,submitReview}=useApp()
 const [pending,setPending]=useState(false);const [error,setError]=useState('');const [rating,setRating]=useState(0);const [comment,setComment]=useState('')
 const worker=currentUser?.id===booking.workerId,customer=currentUser?.id===booking.customerId
 const reviewed=reviews.find(r=>r.bookingId===booking.id)
 const conversation=conversations.find(x=>x.bookingId===booking.id)
 const request=requests.find(r=>r.id===booking.requestId)
 const quote=quotations.find(q=>q.requestId===booking.requestId&&q.status==='Pending')
 const agreed=quotations.find(q=>q.id===booking.quotationId)
 const [proposal,setProposal]=useState(false)
 const [scope,setScope]=useState(request?.description??booking.title)
 const [address,setAddress]=useState(booking.privateAddress||request?.privateAddress||'')
 const [date,setDate]=useState(booking.scheduledDate)
 const [time,setTime]=useState('')
 const [price,setPrice]=useState('')
 const [duration,setDuration]=useState('')
 const blocked=!!conversation?.blockedBy.length
 const run=async(action:()=>Promise<unknown>)=>{setPending(true);setError('');try{await action()}catch(e){setError(e instanceof Error?e.message:c('Try again.','دوبارہ کوشش کریں۔'))}finally{setPending(false)}}
 const label=t('booking.statuses.'+booking.status,{defaultValue:booking.status})
 const btn='rounded-full bg-[#3044EE] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40'
 const secondary='rounded-full border px-4 py-2 text-sm font-bold disabled:opacity-40'
 const field='min-h-11 w-full rounded-xl border border-[#DCDDD5] bg-[#F6F6F1] px-3 py-2 text-sm font-normal'
 return <div className={`rounded-2xl border border-[#DCDDD5] bg-white ${compact?'p-4':'p-6'}`}>
 <div className="flex flex-wrap items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${booking.status==='Completed'?'bg-[#DBF86D]':booking.status==='In progress'?'bg-[#3044EE] text-white':'bg-[#F6F6F1]'}`}>{label}</span>{compact&&<Link to={'/bookings/'+booking.id} className="text-xs font-bold text-[#3044EE]">{c('Details','تفصیل')}</Link>}</div>
 <h3 className="mt-3 font-display text-lg font-bold">{booking.title}</h3>
 {booking.privateAddress&&(!worker||!['Requested','Rejected','Cancelled'].includes(booking.status))&&<p className="mt-1 break-words text-sm text-[#686A73]">{c('Location: ','مقام: ')}{booking.privateAddress}</p>}
 {booking.status==='Requested'&&<p className="mt-2 text-sm text-[#686A73]">{worker?c('Accept to discuss the request. This does not start work.','بات چیت کے لیے درخواست قبول کریں۔ کام ابھی شروع نہیں ہوگا۔'):c('Waiting for the worker to accept. You have not hired anyone.','کارکن کی منظوری کا انتظار ہے۔')}</p>}
 {booking.status==='Discussing'&&<p className="mt-2 text-sm text-[#686A73]">{c('Agree on the work, price, location and time in chat.','چیٹ میں کام، قیمت، مقام اور وقت طے کریں۔')}</p>}
 {(quote||agreed)&&['Quoted','Confirmed','In progress','Completed'].includes(booking.status)&&(()=>{const q=quote??agreed!;return <div className="mt-3 space-y-2 rounded-xl bg-[#F6F6F1] p-3 text-sm"><p className="font-bold text-xl">PKR {q.amountPkr.toLocaleString('en-PK')}</p><p className="break-words whitespace-pre-wrap">{q.workScope}</p><p className="break-words">{q.serviceAddress}</p><p>{q.scheduledDate} · {q.scheduledWindow}</p><p>{q.estimatedDuration}</p></div>})()}
 {booking.status==='Confirmed'&&<p className="mt-2 text-sm text-[#686A73]">{c('Agreement confirmed. The worker is reserved, but work has not started.','معاہدہ منظور ہوگیا۔ کام ابھی شروع نہیں ہوا۔')}</p>}
 <div className="mt-3 flex flex-wrap gap-2">
 {worker&&booking.status==='Requested'&&<button disabled={pending||blocked} onClick={()=>void run(()=>transitionBookingStatus(booking.id,'Discussing'))} className={btn}>{c('Accept & chat','قبول کریں اور بات کریں')}</button>}
 {worker&&['Requested','Discussing','Quoted'].includes(booking.status)&&<button disabled={pending} onClick={()=>void run(()=>transitionBookingStatus(booking.id,'Rejected'))} className={secondary}>{c('Reject request','درخواست مسترد کریں')}</button>}
 {worker&&['Discussing','Quoted'].includes(booking.status)&&<button disabled={pending||blocked} onClick={()=>setProposal(v=>!v)} className={btn}>{c(quote?'Revise agreement':'Send work agreement',quote?'معاہدہ بدلیں':'معاہدہ بھیجیں')}</button>}
 {customer&&booking.status==='Quoted'&&quote&&<><button disabled={pending||blocked} onClick={()=>void run(()=>acceptQuotation(quote.id))} className={btn}>{c('Agree & reserve worker','منظور کریں')}</button><button disabled={pending} onClick={()=>void run(()=>declineQuotation(quote.id))} className={secondary}>{c('Request changes','تبدیلی کی درخواست')}</button></>}
 {worker&&booking.status==='Confirmed'&&<button disabled={pending||blocked} onClick={()=>{if(window.confirm(c('Start the agreed work now?','طے شدہ کام شروع کریں؟')))void run(()=>transitionBookingStatus(booking.id,'In progress'))}} className={btn}>{c('Start work','کام شروع کریں')}</button>}
 {worker&&booking.status==='In progress'&&<button disabled={pending} onClick={()=>{if(window.confirm(c('Mark the work as done?','کام مکمل ہوگیا؟')))void run(()=>transitionBookingStatus(booking.id,'Completed'))}} className="rounded-full bg-[#DBF86D] px-5 py-2.5 text-sm font-bold">{c('Work done','کام مکمل')}</button>}
 {(customer||worker&&booking.status==='Confirmed')&&!['Completed','Cancelled','Rejected','In progress'].includes(booking.status)&&<button disabled={pending} onClick={()=>{if(window.confirm(c('Cancel this request?','درخواست منسوخ کریں؟')))void run(()=>transitionBookingStatus(booking.id,'Cancelled'))}} className={secondary}>{c('Cancel','منسوخ کریں')}</button>}
 </div>
 {worker&&proposal&&['Discussing','Quoted'].includes(booking.status)&&<form className="mt-4 grid gap-3 border-t pt-4" onSubmit={e=>{e.preventDefault();void run(async()=>{await submitQuotation({requestId:booking.requestId,workScope:scope,serviceAddress:address,scheduledDate:date,scheduledWindow:time,amountPkr:Number(price),estimatedDuration:duration,note:''});setProposal(false)})}}>
 <label className="grid gap-1 text-sm font-bold">{c('Work to be done','کام کی تفصیل')}<textarea required minLength={4} maxLength={1000} value={scope} onChange={e=>setScope(e.target.value)} className={field}/></label>
 <label className="grid gap-1 text-sm font-bold">{c('Exact address / landmark','مقام یا نشانی')}<input required minLength={4} maxLength={300} value={address} onChange={e=>setAddress(e.target.value)} className={field}/></label>
 <label className="grid gap-1 text-sm font-bold">{c('Total agreed price (PKR)','مکمل قیمت (روپے)')}<input type="number" required min={100} max={2000000} value={price} onChange={e=>setPrice(e.target.value)} className={field}/></label>
 <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm font-bold">{c('Date','تاریخ')}<input type="date" required value={date} onChange={e=>setDate(e.target.value)} className={field}/></label><label className="grid gap-1 text-sm font-bold">{c('Time','وقت')}<input required maxLength={80} minLength={2} placeholder="10 AM" value={time} onChange={e=>setTime(e.target.value)} className={field}/></label></div>
 <label className="grid gap-1 text-sm font-bold">{c('Estimated duration','متوقع دورانیہ')}<input required minLength={2} maxLength={80} value={duration} onChange={e=>setDuration(e.target.value)} className={field}/></label>
 <button className={btn} disabled={pending||blocked}>{c('Send for customer approval','گاہک کی منظوری کے لیے بھیجیں')}</button></form>}
 {customer&&booking.status==='Completed'&&(reviewed?<p className="mt-3 flex items-center gap-2 font-bold text-sm"><CheckCircle2 className="size-4 text-[#3044EE]"/>{c('Review recorded','ریٹنگ محفوظ ہوگئی')} · {reviewed.rating}/5</p>:<div className="mt-3"><p className="font-bold">{c('How was the service?','کام کیسا رہا؟')}</p><div className="mt-2 flex gap-1">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={c(n+' stars',n+' ستارے')} aria-pressed={rating===n} onClick={()=>setRating(n)} className="grid size-11 place-items-center rounded-xl hover:bg-[#F6F6F1]"><Star className={`size-7 ${rating>=n?'fill-[#DBF86D] text-[#161822]':'text-[#AAA]'}`}/></button>)}</div><textarea aria-label={c('Your feedback','آپ کی رائے')} placeholder={c('Optional feedback','اختیاری رائے')} value={comment} maxLength={1000} onChange={e=>setComment(e.target.value)} rows={compact?1:3} className="mt-2 w-full rounded-xl border p-3 text-sm"/><button disabled={pending||!rating} className="mt-2 rounded-full bg-[#3044EE] px-5 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={()=>void run(()=>submitReview(booking.id,rating,comment))}>{c('Submit review','ریٹنگ دیں')}</button></div>)}
 {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
 </div>
}
