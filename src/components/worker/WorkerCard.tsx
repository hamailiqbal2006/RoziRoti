import { ArrowRight, MapPin, Star, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { WorkerProfile, Review } from '../../types/domain'
import { getInitials, formatPkr } from '../../lib/formatting'
import { getCityById } from '../../data/catalog'
import { workerRating } from '../../lib/workerRanking'
import { CategoryIcon } from '../brand/CategoryIcon'

export function WorkerCard({worker:w,reviews,onRequest,onCompare,compared=false}:{worker:WorkerProfile;reviews:Review[];onRequest?:()=>void;onCompare?:()=>void;compared?:boolean}){
 const {t,i18n}=useTranslation();const r=workerRating(w.userId,reviews);const ur=i18n.language==='ur'
 const city=t('cities.'+w.cityId,{defaultValue:getCityById(w.cityId)?.name??w.cityId})
 return <article className="group flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-[#DCDDD5] bg-white transition-shadow hover:shadow-lg">
   <div className="relative flex h-32 items-start justify-between gap-2 bg-[#E9ECFF] p-4 sm:h-36 sm:p-5">
     <div className="flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-[#3044EE]"><CategoryIcon slug={w.categorySlugs[0]??'all'} className="size-4"/>{t('categories.'+w.categorySlugs[0],{defaultValue:w.profession})}</div>
     <span className={'rounded-full px-3 py-1.5 text-xs font-bold '+(w.available?'bg-[#DBF86D]':'bg-white')}>{w.reserved?t('pro.reserved'):w.busy?t('pro.working'):w.available?t('pro.available'):t('pro.unavailable')}</span>
     <div aria-hidden="true" className="absolute bottom-3 end-5 text-[#3044EE]/15"><CategoryIcon slug={w.categorySlugs[0]??'all'} className="size-20"/></div>
   </div>
   <div className="relative flex flex-1 flex-col px-5 pb-5 sm:px-6">
     <div className="-mt-12 flex items-end justify-between gap-2"><div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-[25px] border-[5px] border-white bg-[#161822] text-2xl font-bold text-[#DBF86D]">{w.avatarUrl?<img src={w.avatarUrl} alt="" className="block h-full w-full object-cover" style={{height:'100%',width:'100%'}}/>:getInitials(w.fullName)}</div>{w.verificationStatus==='verified'&&<span title={t('pro.adminVerified')} className="mb-2 text-[#3044EE]"><CheckCircle2 className="size-5"/></span>}</div>
     <h3 className="mt-3 break-words font-display text-2xl font-bold tracking-tight">{w.fullName}</h3>
     <p className="mt-1 text-sm text-[#686A73]">{w.profession}{w.isDemo?' · '+t('pro.demoProfile'):''}</p>
     <p className="mt-3 flex items-center gap-1.5 text-sm text-[#686A73]"><MapPin className="size-4 shrink-0 text-[#3044EE]"/>{city}{w.serviceAreaIds.includes(w.cityId+':all')?' · '+t('location.wholeCity'):''}</p>
     <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-[#F6F6F1] p-3"><div className="min-w-0"><div className="flex items-center gap-1 font-bold"><Star className="size-4 fill-[#DBF86D]"/>{r.count?r.average.toFixed(1):'—'}</div><div className="mt-1 text-xs text-[#686A73]">{r.count?ur?r.count+' ریٹنگ':r.count+' reviews':t('pro.newWorker')}</div></div><div className="border-s border-[#DCDDD5] ps-3"><div className="font-bold">{w.yearsExperience}</div><div className="mt-1 text-xs text-[#686A73]">{ur?'سال کا تجربہ':'Years experience'}</div></div></div>
     <p className="mt-4 text-sm font-bold">{w.startingPricePkr?t('pro.startingFrom',{price:formatPkr(w.startingPricePkr)}):t('pro.quoteOnRequest')}</p>
     <div className="mt-auto pt-4 grid gap-2">{onRequest&&<button type="button" disabled={!w.available} onClick={onRequest} className="min-h-12 rounded-full bg-[#3044EE] px-4 text-sm font-bold text-white disabled:opacity-40">{t('pro.requestService')}</button>}<div className="flex gap-2"><Link to={'/pros/'+w.userId} className={'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold '+(onRequest?'border border-[#DCDDD5]':'bg-[#3044EE] text-white')}>{t('pro.viewProfile')}<ArrowRight className={'size-4 '+(ur?'rotate-180':'')}/></Link>{onCompare&&<button type="button" aria-pressed={compared} onClick={onCompare} className={'rounded-full border border-[#DCDDD5] px-3 text-xs font-bold '+(compared?'bg-[#DBF86D]':'')}>{t('marketplace.compare')}{compared?' ✓':''}</button>}</div></div>
   </div>
 </article>
}
