import { CommunicationPreference } from '../components/auth/CommunicationPreference'
import { AvatarCrop } from '../components/worker/AvatarCrop'
import { useState, useRef } from 'react'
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
 const [name,setName]=useState(currentUser?.fullName??''),[phone,setPhone]=useState(currentUser?.phone??''),[avatar,setAvatar]=useState(currentUser?.avatarUrl??'')
 const savedAvatar=useRef(avatar)
 const [textFirst,setTextFirst]=useState(currentUser?.textFirst??false)
 const [city,setCity]=useState(PAKISTAN_CITIES.some(c=>c.id===currentUser?.cityId)?currentUser!.cityId!:PAKISTAN_CITIES[0].id),[area,setArea]=useState(getAreasForCity(city).some(a=>a.id===currentUser?.areaId)?currentUser!.areaId!:getAreasForCity(city)[0]?.id??'')
 const [pending,setPending]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[target,setTarget]=useState<'profile'|'account'>('profile')
 const run=async(fn:()=>Promise<unknown>,done:string,scope:'profile'|'account'='profile')=>{setTarget(scope);setPending(true);setError('');setMessage('');try{await fn();setMessage(done)}catch(e){setError(e instanceof Error?e.message:c('Please try again.','دوبارہ کوشش کریں۔'))}finally{setPending(false)}}
 const lifecycle=async(op:'deactivate'|'request_deletion'|'reactivate')=>{if(op!=='reactivate'&&!await ask({title:op==='request_deletion'?c('Request account deletion?','اکاؤنٹ حذف کرنے کی درخواست؟'):c('Deactivate account?','اکاؤنٹ غیر فعال کریں؟'),description:op==='request_deletion'?c('Your profile will be hidden and support will review your deletion request.','پروفائل چھپ جائے گا اور سپورٹ درخواست کا جائزہ لے گی۔'):c('Your profile will be hidden. You can reactivate later.','پروفائل چھپ جائے گا۔ بعد میں دوبارہ فعال کر سکتے ہیں۔'),confirmLabel:op==='request_deletion'?c('Request deletion','حذف کرنے کی درخواست'):c('Deactivate','غیر فعال کریں'),danger:true}))return;void run(()=>setAccountLifecycle(op),c('Account status updated.','اکاؤنٹ کی حالت تبدیل ہوگئی۔'),'account')}
 const feedback=(scope:'profile'|'account')=>target===scope&&<>{message&&<p role="status" className="rounded-xl bg-[#DBF86D] p-3 text-sm font-bold">{message}</p>}{error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}</>
 const field='w-full min-w-0 min-h-12 rounded-xl border border-[#DCDDD5] px-4 bg-[#F6F6F1] font-normal'
 const card='rounded-3xl border border-[#DCDDD5] bg-white p-5 sm:p-7'
 const home=currentUser?.role==='worker'?'/worker/dashboard':currentUser?.role==='admin'?'/admin':'/dashboard'
 if(!currentUser)return null
 return <div className="min-h-dvh bg-[#F6F6F1]"><SiteHeader/><main className="mx-auto max-w-5xl px-4 pt-28 pb-12">
 <Link to={home} className="inline-flex items-center gap-2 text-sm font-bold"><ArrowLeft className="size-4"/>{c('Dashboard','ڈیش بورڈ')}</Link><h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold">{c('Account settings','اکاؤنٹ کی ترتیبات')}</h1>
 {currentUser.deactivatedAt?<section className={card+' mt-6'}><h2 className="text-2xl font-bold">{currentUser.deletionRequestedAt?c('Deletion requested','حذف کرنے کی درخواست'):c('Account deactivated','اکاؤنٹ غیر فعال')}</h2><p className="mt-3 text-sm">{currentUser.deletionRequestedAt?c('Your account is hidden. Support must review your deletion request; the data has not yet been deleted. Reactivating withdraws the request.','اکاؤنٹ چھپا دیا گیا ہے۔ حذف کرنے کی درخواست کا جائزہ باقی ہے۔ دوبارہ فعال کرنے سے درخواست واپس ہو جائے گی۔'):c('Your profile is hidden and marketplace actions are disabled.','پروفائل چھپا دیا گیا ہے۔')}</p><button disabled={pending} onClick={()=>lifecycle('reactivate')} className="mt-5 rounded-full bg-[#DBF86D] px-6 py-3 font-bold">{c('Reactivate account','اکاؤنٹ دوبارہ فعال کریں')}</button></section>:<div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
 <form noValidate aria-busy={pending} className={card+' min-w-0 space-y-5'} onSubmit={e=>{e.preventDefault();setTarget('profile');setMessage('');setError('');const normalized=phone.replace(/[\s-]/g,'');if(name.trim().length<2||name.trim().length>100){setError(c('Enter your full name.','اپنا پورا نام لکھیں۔'));return}if(normalized&&!/^(?:\+92|92|0)3[0-9]{9}$/.test(normalized)){setError(c('Enter a valid Pakistani mobile number.','درست پاکستانی موبائل نمبر لکھیں۔'));return}void run(async()=>{await updateOwnProfile({fullName:name.trim(),phone:normalized,textFirst,cityId:city,areaId:area,...(avatar&&avatar!==savedAvatar.current&&currentUser.role==='customer'?{avatarUrl:avatar}:{})});savedAvatar.current=avatar},c('Changes saved.','تبدیلیاں محفوظ ہوگئیں۔'))}}>
 <h2 className="flex gap-2 items-center text-xl font-bold"><User className="size-5 text-[#3044EE]"/>{c('Personal details','ذاتی معلومات')}</h2>{currentUser.role==='customer'&&<AvatarCrop value={avatar} name={name} onChange={setAvatar}/>}
 <label className="grid gap-2 text-sm font-bold">{c('Full name','پورا نام')}<input className={field} required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
 <label className="grid gap-2 text-sm font-bold">{c('Mobile number (optional)','موبائل نمبر (اختیاری)')}<input type="tel" dir="ltr" className={field} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
 <CommunicationPreference value={textFirst} onChange={setTextFirst}/>
 <LocationFields cityId={city} areaId={area} onChange={(x,y)=>{setCity(x);setArea(y)}}/>
 {feedback('profile')}<button type="submit" disabled={pending} className="w-full rounded-full bg-[#3044EE] px-5 py-3 font-bold text-white disabled:opacity-60">{pending&&target==='profile'?c('Saving…','محفوظ ہو رہا ہے…'):c('Save changes','تبدیلیاں محفوظ کریں')}</button></form>
 <div className="space-y-4">
 <section className={card}><h2 className="flex gap-2 items-center text-xl font-bold"><ShieldCheck className="size-5 text-[#3044EE]"/>{c('Sign-in & security','سائن ان اور سیکیورٹی')}</h2><p className="mt-3 break-all text-sm">{currentUser.email||c('Mobile sign-in','موبائل سائن ان')}</p>{currentUser.email?<Link to="/auth/forgot-password" className="mt-4 inline-block text-sm font-bold text-[#3044EE] underline">{c('Reset password','پاس ورڈ تبدیل کریں')}</Link>:<p className="mt-2 text-sm text-[#686A73]">{c('Sign in using your mobile number and an SMS code.','موبائل نمبر اور SMS کوڈ سے سائن ان کریں۔')}</p>}{currentUser.role==='worker'&&<div className="mt-5"><VerificationComingSoon/></div>}</section>
 <section className={card}><h2 className="flex items-center gap-2 font-bold text-xl"><Languages className="size-5 text-[#3044EE]"/>{c('Language','زبان')}</h2><div className="mt-4 flex gap-2">{(['en','ur'] as const).map(v=><button key={v} aria-pressed={i18n.language===v} onClick={()=>void setAppLanguage(v)} className={`rounded-full px-5 py-3 font-bold ${i18n.language===v?'bg-[#DBF86D]':'border'}`}>{v==='en'?'English':'اردو'}</button>)}</div></section>
 </div>
 {currentUser.role!=='admin'&&<section className={card+' md:col-span-2'}><h2 className="text-xl font-bold">{c('Manage account','اکاؤنٹ کا انتظام')}</h2><p className="mt-2 text-sm text-[#686A73]">{c('Close open jobs and requests before deactivating or requesting deletion.','اکاؤنٹ بند کرنے سے پہلے تمام کھلے کام اور درخواستیں مکمل کریں۔')}</p><div className="mt-4 flex flex-wrap gap-3"><button disabled={pending} onClick={()=>lifecycle('deactivate')} className="rounded-full border px-5 py-3 font-bold">{c('Deactivate account','اکاؤنٹ غیر فعال کریں')}</button><button disabled={pending} onClick={()=>lifecycle('request_deletion')} className="rounded-full border border-red-300 px-5 py-3 font-bold text-red-700">{c('Request account deletion','اکاؤنٹ حذف کرنے کی درخواست')}</button></div></section>}
 </div>}
 <div className="mt-4">{feedback('account')}</div>
 </main></div>
}
