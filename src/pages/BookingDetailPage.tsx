import { ArrowLeft, MessageCircle, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { SiteHeader } from '../components/layout/SiteHeader'
import { JobActions } from '../components/jobs/JobActions'
import { useApp } from '../context/useApp'
import { getCityById,getAreaById } from '../data/catalog'
export function BookingDetailPage(){
 const {id}=useParams();const {i18n,t}=useTranslation();const ur=i18n.language==='ur';const c=(en:string,u:string)=>ur?u:en
 const {bookings,requests,currentUser,conversations}=useApp();const booking=bookings.find(b=>b.id===id)
 const request=requests.find(r=>r.id===booking?.requestId);const conv=conversations.find(x=>x.bookingId===id)
 const access=booking&&(currentUser?.id===booking.customerId||currentUser?.id===booking.workerId||currentUser?.role==='admin')
 return <div className="min-h-dvh bg-[#F6F6F1]"><SiteHeader/><main className="mx-auto max-w-3xl px-4 pt-28 pb-12">
 <Link to={currentUser?.role==='worker'?'/worker/dashboard':'/dashboard'} className="inline-flex items-center gap-2 text-sm font-bold"><ArrowLeft className="size-4"/>{c('Dashboard','ڈیش بورڈ')}</Link>
 {!access||!booking?<p className="mt-6">{c('Request not found.','درخواست نہیں ملی۔')}</p>:<>
 <h1 className="mt-6 font-display text-4xl font-bold sm:text-6xl">{booking.title}</h1>
 <div className="my-5 rounded-3xl bg-[#3044EE] p-6 text-white"><p className="text-sm font-bold">{c('Conversation with','بات چیت')}</p><h2 className="mt-1 text-2xl font-bold">{currentUser?.id===booking.workerId?booking.customerName:booking.workerName}</h2><p className="mt-4 flex items-center gap-2 text-sm"><MapPin className="size-4"/>{t('cities.'+booking.cityId,{defaultValue:getCityById(booking.cityId)?.name??booking.cityId})} · {booking.areaId.endsWith(':other')?c('Other area','دیگر علاقہ'):t('areas.'+booking.areaId,{defaultValue:getAreaById(booking.areaId)?.name??booking.areaId})}</p>{request&&<p className="mt-3 whitespace-pre-wrap break-words">{request.description}</p>}{booking.privateAddress&&(currentUser?.id!==booking.workerId||!['Requested','Rejected','Cancelled'].includes(booking.status))&&<p className="mt-3 text-sm">{booking.privateAddress}</p>}{conv&&<Link to={'/messages/'+conv.id} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#DBF86D] px-5 py-3 font-bold text-[#161822]"><MessageCircle className="size-5"/>{c('Open conversation','بات چیت کھولیں')}</Link>}</div>
 <JobActions booking={booking}/>
 </>}
 </main></div>
}
