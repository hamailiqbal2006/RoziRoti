import { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { Star, CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../../context/useApp'
import { useDialog } from './useDialog'
import { Dialog } from './Dialog'
import type { Booking } from '../../types/domain'

function ReviewForm({booking}:{booking:Booking}){
 const {i18n}=useTranslation(), c=(en:string,ur:string)=>i18n.language==='ur'?ur:en
 const {submitReview}=useApp()
 const [rating,setRating]=useState(0),[comment,setComment]=useState(''),[saving,setSaving]=useState(false),[error,setError]=useState('')
 const submit=async()=>{if(!rating||saving)return;setSaving(true);setError('');try{await submitReview(booking.id,rating,comment)}catch(e){setError(e instanceof Error?e.message:c('Could not save your review. Try again.','ریٹنگ محفوظ نہیں ہوئی۔ دوبارہ کوشش کریں۔'))}finally{setSaving(false)}}
 return <Dialog title={c('How was the work?','کام کیسا رہا؟')} description={c('Your honest rating helps other customers. Please rate this completed job before hiring again.','آپ کی ایماندارانہ ریٹنگ دوسرے صارفین کی مدد کرتی ہے۔ دوبارہ کام کروانے سے پہلے ریٹنگ دیں۔')} icon={<CheckCircle2 className="size-6"/>}>
 <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#F6F6F1] p-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#DBF86D] font-bold">{booking.workerName.slice(0,2).toUpperCase()}</span><div className="min-w-0"><p className="break-words font-bold">{booking.workerName}</p><p className="text-xs text-[#686A73]">{booking.title}</p></div></div>
 <div role="group" aria-label={c('Service rating','کام کی ریٹنگ')} className="mt-5 flex justify-between gap-1">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={c(n+' stars',n+' ستارے')} aria-pressed={rating===n} onClick={()=>setRating(n)} className="grid size-12 place-items-center rounded-xl hover:bg-[#F6F6F1] focus-visible:ring-2 focus-visible:ring-[#3044EE]"><Star className={`size-8 ${rating>=n?'fill-[#DBF86D] text-[#161822]':'text-[#A0A2AD]'}`}/></button>)}</div>
 <p className="mt-1 text-center text-sm font-semibold text-[#686A73]">{rating?c(['','Very poor','Poor','Fair','Good','Excellent'][rating],['','بہت خراب','خراب','مناسب','اچھا','بہترین'][rating]):c('Select 1–5 stars','۱ تا ۵ ستارے منتخب کریں')}</p>
 <label className="mt-5 grid gap-2 text-sm font-bold">{c('Feedback (optional)','رائے (اختیاری)')}<textarea rows={3} maxLength={1000} value={comment} onChange={e=>setComment(e.target.value)} className="w-full resize-y rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-3 font-normal" placeholder={c('Share your experience…','اپنا تجربہ بتائیں…')}/></label>
 {error&&<p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
 <button type="button" disabled={!rating||saving} onClick={()=>void submit()} className="mt-5 min-h-12 w-full rounded-2xl bg-[#3044EE] px-4 font-bold text-white disabled:opacity-45">{saving?c('Saving…','محفوظ ہو رہا ہے…'):c('Submit review','ریٹنگ دیں')}</button>
 <div className="mt-4 flex justify-center gap-4 text-xs font-semibold text-[#686A73]"><Link to="/help">{c('Need help?','مدد چاہیے؟')}</Link><Link to="/settings">{c('Account settings','اکاؤنٹ کی ترتیبات')}</Link></div>
 </Dialog>
}

export function RequiredReview(){
 const {currentUser,bookings,reviews,isLoadingAuth,isSigningOut}=useApp()
 const {busy}=useDialog(),{pathname}=useLocation()
 if(busy||isLoadingAuth||isSigningOut||currentUser?.role!=='customer'||currentUser.deactivatedAt||currentUser.suspended||/^\/(auth|settings|help|contact|privacy|terms|faq)(\/|$)/.test(pathname))return null
 const booking=bookings.filter(b=>b.customerId===currentUser.id&&b.status==='Completed'&&!reviews.some(r=>r.bookingId===b.id)).sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt))[0]
 return booking?<ReviewForm key={booking.id} booking={booking}/>:null
}
