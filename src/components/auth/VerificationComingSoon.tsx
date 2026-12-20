import { IdCard, ShieldCheck } from 'lucide-react'
import { useDialog } from '../feedback/useDialog'
import { useTranslation } from 'react-i18next'
export function VerificationComingSoon(){
 const {i18n}=useTranslation();const c=(en:string,ur:string)=>i18n.language==='ur'?ur:en
 const {ask}=useDialog()
 const open=(type:'cnic'|'police')=>void ask({title:type==='cnic'?c('CNIC verification','شناختی کارڈ کی تصدیق'):c('Police clearance certificate','پولیس کریکٹر سرٹیفکیٹ'),description:type==='cnic'?c('Available in the next update. No CNIC information is collected.','اگلی اپ ڈیٹ میں دستیاب ہوگا۔ شناختی کارڈ کی معلومات نہیں لی جاتیں۔'):c('Available in the next update. No police clearance documents are collected.','اگلی اپ ڈیٹ میں دستیاب ہوگا۔ پولیس سرٹیفکیٹ ابھی نہیں لیا جاتا۔'),confirmLabel:c('Got it','ٹھیک ہے'),notice:true})
 return <div className="grid gap-3">
 {(['cnic','police'] as const).map(v=><button key={v} type="button" onClick={()=>open(v)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-[#DCDDD5] px-4 py-3 text-start font-bold">{v==='cnic'?<IdCard className="size-5 shrink-0 text-[#3044EE]"/>:<ShieldCheck className="size-5 shrink-0 text-[#3044EE]"/>}<span>{v==='cnic'?c('CNIC verification','شناختی کارڈ کی تصدیق'):c('Police clearance certificate','پولیس کریکٹر سرٹیفکیٹ')}</span><span className="ms-auto shrink-0 text-xs text-[#757781]">{c('Coming soon','جلد آرہا ہے')}</span></button>)}
 </div>
}
