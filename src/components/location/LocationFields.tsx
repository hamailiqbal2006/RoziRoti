import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PAKISTAN_CITIES, getAreasForCity, getCityById } from '../../data/catalog'

const field = 'min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-white px-4 text-base'
export function LocationFields({cityId,areaId,onChange,hideArea=false}:{cityId:string;areaId?:string;onChange:(city:string,area:string)=>void;hideArea?:boolean}) {
 const {t,i18n}=useTranslation()
 const ur=i18n.language==='ur'
 const [province,setProvince]=useState(getCityById(cityId)?.province??'Punjab')
 const currentProvince=getCityById(cityId)?.province??province
 const cities=PAKISTAN_CITIES.filter(c=>c.province===currentProvince).sort((a,b)=>a.name.localeCompare(b.name))
 const areas=getAreasForCity(cityId)
 const selectCity=(id:string)=>onChange(id,getAreasForCity(id)[0]?.id??'')
 return <div className="grid gap-4">
   <label className="grid gap-2 text-sm font-bold">{ur?'صوبہ / علاقہ':'Province / region'}
    <select className={field} value={currentProvince} onChange={e=>{setProvince(e.target.value); const first=PAKISTAN_CITIES.find(c=>c.province===e.target.value);if(first)selectCity(first.id)}}>
      <optgroup label={ur?'چار صوبے':'Provinces (4)'}>{['Punjab','Sindh','Khyber Pakhtunkhwa','Balochistan'].map(p=><option key={p} value={p}>{t('provinces.'+p,{defaultValue:p})}</option>)}</optgroup>
      <optgroup label={ur?'وفاقی دارالحکومت اور دیگر علاقے':'Capital territory & other regions'}>{['ICT','Azad Jammu and Kashmir','Gilgit-Baltistan'].map(p=><option key={p} value={p}>{p==='ICT'?(ur?'اسلام آباد وفاقی دارالحکومت':'Islamabad Capital Territory'):t('provinces.'+p,{defaultValue:p})}</option>)}</optgroup>
    </select>
   </label>
   <label className="grid gap-2 text-sm font-bold">{ur?'شہر یا ضلع':'City or district'}
    <select className={field} value={cityId} onChange={e=>selectCity(e.target.value)}>
      {cities.map(c=><option key={c.id} value={c.id}>{t('cities.'+c.id,{defaultValue:c.name})}</option>)}
    </select>
   </label>
   {!hideArea&&<label className="grid gap-2 text-sm font-bold">{ur?'علاقہ / محلہ':'Area / neighborhood'}
    <select className={field} value={areaId??areas[0]?.id??''} onChange={e=>onChange(cityId,e.target.value)}>
      {areas.map(a=><option key={a.id} value={a.id}>{a.id.endsWith(':other')?(ur?'دیگر علاقہ':'Other / unlisted area'):t('areas.'+a.id,{defaultValue:a.name})}</option>)}
    </select>
   </label>}
 </div>
}
