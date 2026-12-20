import { useEffect, useId, useRef, type ReactNode } from 'react'
import { RoziRotiLogo } from '../brand/RoziRotiLogo'

export function Dialog({title,description,icon,children,onDismiss}:{title:string;description?:string;icon?:ReactNode;children:ReactNode;onDismiss?:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),heading=useId(),body=useId()
 useEffect(()=>{const el=ref.current;el?.showModal();return()=>{if(el?.open)el.close()}},[])
 return <dialog ref={ref} aria-labelledby={heading} aria-describedby={description?body:undefined} onCancel={e=>{e.preventDefault();onDismiss?.()}} className="rr-popup m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[440px] overflow-y-auto rounded-[28px] border border-[#E1E2DA] bg-white p-0 text-[#161822] shadow-2xl backdrop:bg-[#161822]/55 backdrop:backdrop-blur-[3px]">
 <div className="p-6 sm:p-8"><div className="mb-6 flex items-center justify-between"><RoziRotiLogo/><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#EFF0FF] text-[#3044EE]">{icon}</span></div>
 <h2 id={heading} className="font-display text-[28px] leading-tight font-bold tracking-tight">{title}</h2>{description&&<p id={body} className="mt-2 text-sm leading-relaxed text-[#686A73]">{description}</p>}{children}</div>
 </dialog>
}
