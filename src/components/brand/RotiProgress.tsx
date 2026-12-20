import { BittenRotiMark } from './BittenRotiMark'
import { useTranslation } from 'react-i18next'
export function RotiProgress({step,total}:{step:number;total:number}) {
 const {i18n}=useTranslation()
 const ur=i18n.language==='ur'
 const progress=Math.max(0,Math.min(1,(step-1)/Math.max(total-1,1)))
 return <div className="mb-6">
   <div className="flex items-center justify-between text-sm font-bold text-[#161822]">
     <span>{ur?'آپ کی پیش رفت':'Your progress'}</span><span>{ur?`مرحلہ ${step} از ${total}`:`Step ${step} of ${total}`}</span>
   </div>
   <div role="progressbar" aria-label={ur?'رجسٹریشن کی پیش رفت':'Registration progress'} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} className="relative mx-4 mt-4 h-8 flex items-center">
     <div className="h-2 w-full rounded-full bg-[#DCDDD5]"/>
     <div className="absolute start-0 h-2 rounded-full bg-[#3044EE] motion-safe:transition-[width] duration-500" style={{width:`${progress*100}%`}}/>
     <div className="absolute top-0 h-8 w-8 motion-safe:transition-[inset-inline-start] duration-500" style={{insetInlineStart:`calc(${progress*100}% - 16px)`}}>
       <div className="h-8 w-8 motion-safe:transition-transform duration-500" style={{transform:`rotate(${(ur?-1:1)*progress*720}deg)`}}><BittenRotiMark decorative className="h-full w-full"/></div>
     </div>
   </div>
 </div>
}
