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
 return <DialogContext.Provider value={{ask,busy:!!options}}>{children}{options&&<Dialog title={options.title} description={options.description} icon={options.danger?<AlertTriangle/>:<Info/>} onDismiss={()=>finish(false)}><div className="mt-7 flex flex-wrap gap-3">{!options.notice&&<button type="button" autoFocus className="min-h-12 flex-1 rounded-2xl border border-[#DCDDD5] px-4 font-bold" onClick={()=>finish(false)}>{options.cancelLabel??(i18n.language==='ur'?'واپس':'Go back')}</button>}<button type="button" autoFocus={options.notice} className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 font-bold text-white ${options.danger?'bg-red-700':'bg-[#3044EE]'}`} onClick={()=>finish(true)}>{options.confirmLabel}{!options.notice&&<ArrowRight className="size-4"/>}</button></div></Dialog>}</DialogContext.Provider>
}
