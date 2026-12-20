import { CommunicationPreference } from '../components/auth/CommunicationPreference'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { User, ShieldCheck, Languages, ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { LocationFields } from '../components/location/LocationFields'
import { PAKISTAN_CITIES,getAreasForCity } from '../data/catalog'
import { setAppLanguage } from '../i18n'
import { useDialog } from '../components/feedback/useDialog'
import { VerificationComingSoon } from '../components/auth/VerificationComingSoon'

export function AccountSettingsPage(){
 const {ask}=useDialog()
 const {currentUser,updateOwnProfile,setAccountLifecycle}=useApp()
 const {i18n}=useTranslation();const ur=i18n.language==='ur',c=(en:string,u:string)=>ur?u:en
 const [name,setName]=useState(currentUser?.fullName??''),[phone,setPhone]=useState(currentUser?.phone??'')
 const [textFirst,setTextFirst]=useState(currentUser?.textFirst??false)
 const [city,setCity]=useState(currentUser?.cityId??PAKISTAN_CITIES[0].id),[area,setArea]=useState(currentUser?.areaId??getAreasForCity(city)[0]?.id??'')
 const [pending,setPending]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
 const run=async(fn:()=>Promise<unknown>,done:string)=>{setPending(true);setError('');setMessage('');try{await fn();setMessage(done)}catch(e){setError(e instanceof Error?e.message:c('Please try again.','دوبارہ کوشش کریں۔'))}finally{setPending(false)}}
 const lifecycle=async(op:'deactivate'|'request_deletion'|'reactivate')=>{if(op!=='reactivate'&&!await ask({title:op==='request_deletion'?c('Request account deletion?','اکاؤنٹ حذف کرنے کی درخواست؟'):c('Deactivate account?','اکاؤنٹ غیر فعال کریں؟'),description:op==='request_deletion'?c('Your profile will be hidden and support will review your deletion request.','پروفائل چھپ جائے گا اور سپورٹ درخواست کا جائزہ لے گی۔'):c('Your profile will be hidden. You can reactivate later.','پروفائل چھپ جائے گا۔ بعد میں دوبارہ فعال کر سکتے ہیں۔'),confirmLabel:op==='request_deletion'?c('Request deletion','حذف کرنے کی درخواست'):c('Deactivate','غیر فعال کریں'),danger:true}))return;void run(()=>setAccountLifecycle(op),c('Account status updated.','اکاؤنٹ کی حالت تبدیل ہوگئی۔'))}
 const field='min-h-12 rounded-xl border border-[#DCDDD5] px-4 bg-[#F6F6F1] font-normal'
 const card='rounded-3xl border border-[#DCDDD5] bg-white p-5 sm:p-7'
 const home=currentUser?.role==='worker'?'/worker/dashboard':currentUser?.role==='admin'?'/admin':'/dashboard'
 if(!currentUser)return null
 return <div className="min-h-dvh bg-[#F6F6F1]"><SiteHeader/><main className="mx-auto max-w-5xl px-4 pt-28 pb-12">
 <Link to={home} className="inline-flex items-center gap-2 text-sm font-bold"><ArrowLeft className="size-4"/>{c('Dashboard','ڈیش بورڈ')}</Link><h1 className="mt-4 font-display text-4xl sm:text-6xl font-bold">{c('Your account.','آپ کا اکاؤنٹ۔')}</h1>
 {currentUser.deactivatedAt?<section className={card+' mt-6'}><h2 className="text-2xl font-bold">{currentUser.deletionRequestedAt?c('Deletion requested','حذف کرنے کی درخواست'):c('Account deactivated','اکاؤنٹ غیر فعال')}</h2><p className="mt-3 text-sm">{currentUser.deletionRequestedAt?c('Your account is hidden. Support must review your deletion request; the data has not yet been deleted. Reactivating withdraws the request.','اکاؤنٹ چھپا دیا گیا ہے۔ حذف کرنے کی درخواست کا جائزہ باقی ہے۔ دوبارہ فعال کرنے سے درخواست واپس ہو جائے گی۔'):c('Your profile is hidden and marketplace actions are disabled.','پروفائل چھپا دیا گیا ہے۔')}</p><button disabled={pending} onClick={()=>lifecycle('reactivate')} className="mt-5 rounded-full bg-[#DBF86D] px-6 py-3 font-bold">{c('Reactivate account','اکاؤنٹ دوبارہ فعال کریں')}</button></section>:<div className="mt-6 grid gap-4 md:grid-cols-2">
 <form className={card+' space-y-4'} onSubmit={e=>{e.preventDefault();if(phone.trim()&&!/^(?:\+92|92|0)3[0-9]{9}$/.test(phone.replace(/[\s-]/g,''))){setError(c('Enter a valid Pakistani mobile number.','درست پاکستانی موبائل نمبر لکھیں۔'));return}void run(()=>updateOwnProfile({fullName:name.trim(),phone:phone.trim(),textFirst,cityId:city,areaId:area}),c('Profile saved.','پروفائل محفوظ ہوگیا۔'))}}>
 <h2 className="flex gap-2 items-center text-xl font-bold"><User className="size-5 text-[#3044EE]"/>{c('Profile','پروفائل')}</h2>
 <label className="grid gap-2 text-sm font-bold">{c('Full name','پورا نام')}<input className={field} required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
 <label className="grid gap-2 text-sm font-bold">{c('Mobile number (optional)','موبائل نمبر (اختیاری)')}<input type="tel" dir="ltr" className={field} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
 <CommunicationPreference value={textFirst} onChange={setTextFirst}/>
 <LocationFields cityId={city} areaId={area} onChange={(x,y)=>{setCity(x);setArea(y)}}/>
 <button disabled={pending} className="w-full rounded-full bg-[#3044EE] px-5 py-3 font-bold text-white">{c('Save changes','تبدیلیاں محفوظ کریں')}</button></form>
 <div className="space-y-4">
 <section className={card}><h2 className="flex gap-2 items-center text-xl font-bold"><ShieldCheck className="size-5 text-[#3044EE]"/>{c('Sign-in & security','سائن ان اور سیکیورٹی')}</h2><p className="mt-3 break-all text-sm">{currentUser.email}</p><Link to="/auth/forgot-password" className="mt-4 inline-block text-sm font-bold text-[#3044EE] underline">{c('Reset password','پاس ورڈ تبدیل کریں')}</Link>{currentUser.role==='worker'&&<div className="mt-5"><VerificationComingSoon/></div>}</section>
 <section className={card}><h2 className="flex items-center gap-2 font-bold text-xl"><Languages className="size-5 text-[#3044EE]"/>{c('Language','زبان')}</h2><div className="mt-4 flex gap-2">{(['en','ur'] as const).map(v=><button key={v} aria-pressed={i18n.language===v} onClick={()=>void setAppLanguage(v)} className={`rounded-full px-5 py-3 font-bold ${i18n.language===v?'bg-[#DBF86D]':'border'}`}>{v==='en'?'English':'اردو'}</button>)}</div></section>
 </div>
 {currentUser.role!=='admin'&&<section className={card+' md:col-span-2'}><h2 className="text-xl font-bold">{c('Manage account','اکاؤنٹ کا انتظام')}</h2><p className="mt-2 text-sm text-[#686A73]">{c('Close open jobs and requests before deactivating or requesting deletion.','اکاؤنٹ بند کرنے سے پہلے تمام کھلے کام اور درخواستیں مکمل کریں۔')}</p><div className="mt-4 flex flex-wrap gap-3"><button disabled={pending} onClick={()=>lifecycle('deactivate')} className="rounded-full border px-5 py-3 font-bold">{c('Deactivate account','اکاؤنٹ غیر فعال کریں')}</button><button disabled={pending} onClick={()=>lifecycle('request_deletion')} className="rounded-full border border-red-300 px-5 py-3 font-bold text-red-700">{c('Request account deletion','اکاؤنٹ حذف کرنے کی درخواست')}</button></div></section>}
 </div>}
 {message&&<p role="status" className="mt-4 rounded-xl bg-[#DBF86D] p-4 font-bold">{message}</p>}{error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
 </main></div>
}
