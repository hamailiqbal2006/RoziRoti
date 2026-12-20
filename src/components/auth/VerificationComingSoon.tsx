import { useRef, useState } from 'react'
import { IdCard, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
export function VerificationComingSoon(){
 const {i18n}=useTranslation();const c=(en:string,ur:string)=>i18n.language==='ur'?ur:en
 const dialog=useRef<HTMLDialogElement>(null);const [type,setType]=useState<'cnic'|'police'>('cnic')
 const open=(next:'cnic'|'police')=>{setType(next);dialog.current?.showModal()}
 return <div className="grid gap-3">
 {(['cnic','police'] as const).map(v=><button key={v} type="button" onClick={()=>open(v)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-[#DCDDD5] px-4 py-3 text-start font-bold">{v==='cnic'?<IdCard className="size-5 shrink-0 text-[#3044EE]"/>:<ShieldCheck className="size-5 shrink-0 text-[#3044EE]"/>}<span>{v==='cnic'?c('CNIC verification','شناختی کارڈ کی تصدیق'):c('Police clearance certificate','پولیس کریکٹر سرٹیفکیٹ')}</span><span className="ms-auto shrink-0 text-xs text-[#757781]">{c('Coming soon','جلد آرہا ہے')}</span></button>)}
 <dialog ref={dialog} aria-labelledby="verification-heading" className="m-auto w-[min(90vw,420px)] rounded-3xl border border-[#DCDDD5] bg-white p-6 text-[#161822] shadow-xl backdrop:bg-black/50"><ShieldCheck className="size-10 text-[#3044EE]"/><h2 id="verification-heading" className="mt-4 font-display text-2xl font-bold">{type==='cnic'?c('CNIC verification','شناختی کارڈ کی تصدیق'):c('Police clearance certificate','پولیس کریکٹر سرٹیفکیٹ')}</h2><p role="status" className="mt-3 text-sm">{type==='cnic'?c('Available in the next update. No CNIC information is collected.','اگلی اپ ڈیٹ میں دستیاب ہوگا۔ شناختی کارڈ کی معلومات نہیں لی جاتیں۔'):c('Available in the next update. No police clearance documents are collected.','اگلی اپ ڈیٹ میں دستیاب ہوگا۔ پولیس سرٹیفکیٹ ابھی نہیں لیا جاتا۔')}</p><button type="button" autoFocus onClick={()=>dialog.current?.close()} className="mt-6 w-full rounded-full bg-[#3044EE] p-3 font-bold text-white">{c('Got it','ٹھیک ہے')}</button></dialog>
 </div>
}
