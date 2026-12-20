import { createContext, useContext } from 'react'
export type DialogOptions={title:string;description?:string;urduDescription?:string;confirmLabel:string;cancelLabel?:string;danger?:boolean;notice?:boolean}
export const DialogContext=createContext<{ask:(options:DialogOptions)=>Promise<boolean>;busy:boolean}|null>(null)
export function useDialog(){const ctx=useContext(DialogContext);if(!ctx)throw new Error('DialogProvider required');return ctx}
