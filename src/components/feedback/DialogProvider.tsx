import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowRight, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Dialog } from './Dialog'
import { DialogContext, type DialogOptions } from './useDialog'

export function DialogProvider({children}:{children:ReactNode}){
 const {i18n}=useTranslation()
 const [options,setOptions]=useState<DialogOptions|null>(null)
 const resolver=useRef<((value:boolean)=>void)|null>(null)
 const ask=useCallback((next:DialogOptions)=>new Promise<boolean>(resolve=>{if(resolver.current){resolve(false);return}resolver.current=resolve;setOptions(next)}),[])
 const finish=(answer:boolean)=>{const resolve=resolver.current;resolver.current=null;setOptions(null);resolve?.(answer)}
 useEffect(()=>()=>{resolver.current?.(false);resolver.current=null},[])
 useEffect(()=>{const invalid=(event:Event)=>{event.preventDefault();const input=event.target as HTMLInputElement;if(resolver.current)return;const ur=i18n.language==='ur';const desc=input.validity?.valueMissing?(ur?'درکار معلومات لکھیں۔':'Please fill in the required field.'):input.validity?.typeMismatch?(ur?'درست معلومات لکھیں۔':'Please enter a valid value.'):input.validity?.tooShort?(ur?'مزید معلومات لکھیں۔':'Please enter a little more information.'):(ur?'درست معلومات لکھیں۔':input.validationMessage||'Please check your entry.');void ask({title:ur?'معلومات چیک کریں':'Check your details',description:desc,confirmLabel:ur?'ٹھیک ہے':'Got it',notice:true}).then(()=>input.focus())};document.addEventListener('invalid',invalid,true);return()=>document.removeEventListener('invalid',invalid,true)},[ask,i18n.language])
 return <DialogContext.Provider value={{ask,busy:!!options}}>{children}{options&&<Dialog title={options.title} description={options.description} icon={options.danger?<AlertTriangle/>:<Info/>} onDismiss={()=>finish(false)}>{options.urduDescription&&<p lang="ur" dir="rtl" className="mt-4 border-t border-[#DCDDD5] pt-4 text-sm leading-loose text-[#555966]">{options.urduDescription}</p>}<div className="mt-7 flex flex-wrap gap-3">{!options.notice&&<button type="button" autoFocus className="min-h-12 flex-1 rounded-2xl border border-[#DCDDD5] px-4 font-bold" onClick={()=>finish(false)}>{options.cancelLabel??(i18n.language==='ur'?'واپس':'Go back')}</button>}<button type="button" autoFocus={options.notice} className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 font-bold text-white ${options.danger?'bg-red-700':'bg-[#3044EE]'}`} onClick={()=>finish(true)}>{options.confirmLabel}{!options.notice&&<ArrowRight className="size-4"/>}</button></div></Dialog>}</DialogContext.Provider>
}
