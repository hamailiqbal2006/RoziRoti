import { ArrowLeft, ArrowRight, Check, IdCard, MapPin } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { SiteHeader } from '../components/layout/SiteHeader'
import { RotiProgress } from '../components/brand/RotiProgress'
import { LocationFields } from '../components/location/LocationFields'
import { useApp } from '../context/useApp'
import { getAreasForCity, PAKISTAN_CITIES } from '../data/catalog'
import { CategoryIcon } from '../components/brand/CategoryIcon'

export function WorkerOnboardingPage() {
 const {t,i18n}=useTranslation()
 const ur=i18n.language==='ur'
 const copy=(en:string,u:string)=>ur?u:en
 const {currentUser,currentWorkerProfile,categories,updateOwnProfile,upsertWorkerProfile}=useApp()
 const navigate=useNavigate()
 const [step,setStep]=useState(1)
 const [selected,setSelected]=useState<string[]>(currentWorkerProfile?.categorySlugs??[])
 const [city,setCity]=useState(currentWorkerProfile?.cityId??currentUser?.cityId??PAKISTAN_CITIES[0].id)
 const [areas,setAreas]=useState<string[]>(currentWorkerProfile?.serviceAreaIds??(currentUser?.areaId?[currentUser.areaId]:[]))
 const [price,setPrice]=useState(String(currentWorkerProfile?.startingPricePkr??''))
 const [years,setYears]=useState(currentWorkerProfile?.yearsExperience??0)
 const [available,setAvailable]=useState(currentWorkerProfile?.available??true)
 const [cnic,setCnic]=useState(false)
 const [error,setError]=useState('')
 const [saving,setSaving]=useState(false)
 const titles=[copy('What work do you do?','آپ کیا کام کرتے ہیں؟'),copy('Where do you work?','آپ کہاں کام کرتے ہیں؟'),copy('Ready to work?','کام کے لیے تیار ہیں؟')]
 const cityAreas=getAreasForCity(city)
 const toggle=(values:string[],id:string)=>values.includes(id)?values.filter(x=>x!==id):[...values,id]
 const next=async()=>{
   setError('')
   if(step===1&&!selected.length){setError(copy('Choose at least one type of work.','کم از کم ایک کام منتخب کریں۔'));return}
   if(step===2&&!areas.length){setError(copy('Choose at least one area.','کم از کم ایک علاقہ منتخب کریں۔'));return}
   if(step<3){setStep(s=>s+1);return}
   if(price&&(!Number.isInteger(Number(price))||Number(price)<1||Number(price)>2000000)){setError(copy('Enter a valid visit price.','درست قیمت درج کریں۔'));return}
   setSaving(true)
   try{
     const trades=selected.map(id=>categories.find(c=>c.slug===id)?.name??id)
     await updateOwnProfile({cityId:city,areaId:areas[0].endsWith(':all')?city+':other':areas[0]})
     await upsertWorkerProfile({profession:trades.join(', '),categorySlugs:selected,skills:trades,yearsExperience:years,cityId:city,serviceAreaIds:areas,available,bio:currentWorkerProfile?.bio??'',pricingNote:currentWorkerProfile?.pricingNote??'',startingPricePkr:price?Number(price):null,portfolio:currentWorkerProfile?.portfolio??[]})
     navigate('/worker/dashboard',{replace:true})
   }catch{setError(copy('Could not save your profile. Please try again.','پروفائل محفوظ نہیں ہوا۔ دوبارہ کوشش کریں۔'))}
   finally{setSaving(false)}
 }
 return <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
   <SiteHeader/>
   <main className="mx-auto max-w-2xl px-4 pt-28 pb-12">
     <div className="rounded-[28px] bg-white border border-[#DCDDD5] p-5 sm:p-9">
       <RotiProgress step={step} total={3}/>
       <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">{titles[step-1]}</h1>
       {step===1&&<div className="mt-6 grid grid-cols-2 gap-3">
         {categories.filter(c=>c.active).map(c=><button key={c.slug} type="button" aria-pressed={selected.includes(c.slug)} onClick={()=>setSelected(v=>toggle(v,c.slug))} className={`relative min-h-24 rounded-2xl border p-4 text-start font-bold transition-colors ${selected.includes(c.slug)?'border-[#3044EE] bg-[#DBF86D]':'border-[#DCDDD5] bg-[#F6F6F1]'}`}>
           <CategoryIcon slug={c.slug} className="mb-2 h-6 w-6"/><span>{t('categories.'+c.slug,{defaultValue:c.name})}</span>{selected.includes(c.slug)&&<Check className="absolute end-3 top-3 h-4 w-4"/>}
         </button>)}
       </div>}
       {step===2&&<div className="mt-6 space-y-5">
         <LocationFields cityId={city} hideArea onChange={(id)=>{setCity(id);setAreas([])}}/>
         <div className="flex items-center justify-between gap-2"><h2 className="font-bold">{copy('Areas you can visit','وہ علاقے جہاں آپ جا سکتے ہیں')}</h2><button type="button" className="text-sm text-[#3044EE] font-bold underline" onClick={()=>setAreas([city+':all'])}>{copy('Cover whole city','پورے شہر میں کام کریں')}</button></div>
         <button type="button" aria-pressed={areas.includes(city+':all')} onClick={()=>setAreas(areas.includes(city+':all')?[]:[city+':all'])} className={`w-full rounded-2xl border p-4 text-start font-bold ${areas.includes(city+':all')?'bg-[#DBF86D] border-[#3044EE]':'bg-[#F6F6F1]'}`}>{copy('Whole city — every neighborhood','پورا شہر — تمام محلے')}</button>
         <div className="grid gap-2 sm:grid-cols-2">{cityAreas.filter(a=>!a.id.endsWith(':other')).map(a=><button key={a.id} type="button" aria-pressed={areas.includes(a.id)} onClick={()=>setAreas(v=>toggle(v.filter(x=>!x.endsWith(':all')),a.id))} className={`flex min-h-12 items-center gap-2 rounded-2xl border px-4 text-start text-sm font-bold ${areas.includes(a.id)?'border-[#3044EE] bg-[#DBF86D]':'border-[#DCDDD5]'}`}><MapPin className="h-4 w-4"/>{t('areas.'+a.id,{defaultValue:a.name})}{areas.includes(a.id)&&<Check className="ms-auto h-4 w-4"/>}</button>)}</div>
       </div>}
       {step===3&&<div className="mt-6 space-y-5">
         <label className="grid gap-2 font-bold">{copy('Years of experience (optional)','تجربہ کتنے سال؟ (اختیاری)')}<select value={years} onChange={e=>setYears(Number(e.target.value))} className="min-h-12 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4">{Array.from({length:51},(_,i)=><option key={i} value={i}>{i===0?copy('Just starting','ابھی شروع کیا ہے'):i}</option>)}</select></label>
         <label className="grid gap-2 font-bold">{copy("Starting visit price (PKR, optional)","ابتدائی وزٹ کی قیمت (روپے، اختیاری)")}<input type="number" min="1" max="2000000" inputMode="numeric" value={price} onChange={e=>setPrice(e.target.value)} placeholder={copy("Discuss in chat","چیٹ میں طے کریں")} className="min-h-12 rounded-2xl border px-4"/></label>
         <button type="button" role="switch" disabled={currentWorkerProfile?.busy} aria-checked={available} onClick={()=>setAvailable(v=>!v)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-[#DCDDD5] px-4 font-bold">{copy('Available for work','کام کے لیے دستیاب')}<span className={`rounded-full px-4 py-2 text-sm ${available?'bg-[#DBF86D]':'bg-[#DCDDD5]'}`}>{available?copy('Yes','ہاں'):copy('No','نہیں')}</span></button>
         <button type="button" aria-expanded={cnic} onClick={()=>setCnic(v=>!v)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-[#DCDDD5] p-4 text-start font-bold"><IdCard className="h-6 w-6 text-[#3044EE]"/>{copy('Verify CNIC','شناختی کارڈ کی تصدیق')}<span className="ms-auto text-xs text-[#757781]">{copy('Coming soon','جلد آرہا ہے')}</span></button>
         {cnic&&<p role="status" className="rounded-xl bg-[#F6F6F1] p-4 text-sm">{copy('CNIC verification will be available in the next update. No CNIC information is collected now.','شناختی کارڈ کی تصدیق اگلی اپ ڈیٹ میں دستیاب ہوگی۔ ابھی شناختی کارڈ کی معلومات نہیں لی جاتیں۔')}</p>}
       </div>}
       {error&&<p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
       <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#DCDDD5] pt-5">
        {step>1?<button type="button" disabled={saving} onClick={()=>{setStep(s=>s-1);setError('')}} className="inline-flex min-h-12 items-center gap-2 rounded-full border px-4 font-bold"><ArrowLeft className={`h-4 w-4 ${ur?'rotate-180':''}`}/>{copy('Back','واپس')}</button>:<span/>}
        <button type="button" disabled={saving} onClick={()=>void next()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#3044EE] px-6 font-bold text-white disabled:opacity-50">{saving?copy('Saving...','محفوظ ہو رہا ہے...'):step===3?copy('Start working','کام شروع کریں'):copy('Continue','آگے بڑھیں')}<ArrowRight className={`h-4 w-4 ${ur?'rotate-180':''}`}/></button>
       </div>
     </div>
   </main>
 </div>
}
