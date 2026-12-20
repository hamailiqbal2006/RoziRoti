import { Ear } from 'lucide-react'
import { useTranslation } from 'react-i18next'
export function CommunicationPreference({value,onChange}:{value:boolean;onChange:(value:boolean)=>void}){
 const {i18n}=useTranslation();const ur=i18n.language==='ur'
 return <label className="flex items-start gap-3 rounded-2xl border bg-[#F6F6F1] p-4"><Ear className="mt-1 size-5 shrink-0 text-[#3044EE]"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{ur?'سماعت میں دشواری ہے؟ (اختیاری)':'Deaf or hard of hearing? (optional)'}</span><span className="mt-1 block text-xs leading-relaxed text-[#686A73]">{ur?'منتخب کرنے سے صرف چیٹ کے ساتھی کو لکھ کر بات کرنے کی ترجیح بتائی جائے گی۔ کبھی بھی تبدیل کریں۔':'Select to share a text-first preference only with chat partners. You can change this anytime.'}</span>{!ur&&<span lang="ur" dir="rtl" className="mt-2 block text-sm leading-loose">سماعت میں دشواری ہے؟ (اختیاری) منتخب کرنے سے چیٹ کے ساتھی کو تحریری گفتگو کی ترجیح بتائی جائے گی۔</span>}</span><input type="checkbox" checked={value} onChange={e=>onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#3044EE]"/></label>
}
