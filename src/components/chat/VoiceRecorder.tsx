import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Trash2, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function VoiceRecorder({onSend,disabled}:{onSend:(voice:{blob:Blob;duration:number})=>Promise<void>;disabled?:boolean}){
 const {i18n}=useTranslation();const c=(en:string,ur:string)=>i18n.language==='ur'?ur:en
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),start=useRef(0),timer=useRef<number>(0),mounted=useRef(true)
 const [mode,setMode]=useState<'idle'|'permission'|'recording'|'preview'|'sending'>('idle')
 const [duration,setDuration]=useState(0),[blob,setBlob]=useState<Blob|null>(null),[url,setUrl]=useState(''),[error,setError]=useState('')
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;window.clearInterval(timer.current);if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop())}},[])
 useEffect(()=>{if(!blob)return;const u=URL.createObjectURL(blob);const tick=window.setTimeout(()=>setUrl(u),0);return()=>{window.clearTimeout(tick);URL.revokeObjectURL(u)}},[blob])
 const stop=()=>{if(recorder.current?.state==='recording')recorder.current.stop();window.clearInterval(timer.current);stream.current?.getTracks().forEach(t=>t.stop())}
 const record=async()=>{
  setError('');setMode('permission')
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('unavailable')
   const media=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current){media.getTracks().forEach(t=>t.stop());return}
   stream.current=media;const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))
   const r=new MediaRecorder(media,mime?{mimeType:mime}:undefined),chunks:Blob[]=[];recorder.current=r
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onstop=()=>{if(!mounted.current)return;const d=Math.min(90,Math.max(1,Math.round((Date.now()-start.current)/1000)));const next=new Blob(chunks,{type:r.mimeType||chunks[0]?.type});if(!next.size){setMode('idle');return}setUrl('');setBlob(next);setDuration(d);setMode('preview')}
   r.onerror=()=>{stop();setError(c('Recording failed. You can still type a message.','ریکارڈنگ نہیں ہو سکی۔ پیغام لکھیں۔'));setMode('idle')}
   start.current=Date.now();setDuration(0);r.start();setMode('recording');timer.current=window.setInterval(()=>{const d=Math.floor((Date.now()-start.current)/1000);setDuration(d);if(d>=90)stop()},250)
  }catch{stream.current?.getTracks().forEach(t=>t.stop());if(mounted.current){setMode('idle');setError(c('Microphone unavailable. Allow access or type a message.','مائیک دستیاب نہیں۔ اجازت دیں یا پیغام لکھیں۔'))}}
 }
 const send=async()=>{if(!blob||disabled)return;setMode('sending');setError('');try{await onSend({blob,duration});if(mounted.current){setBlob(null);setMode('idle')}}catch{if(mounted.current){setMode('preview');setError(c('Voice note could not be sent. Try again.','آواز نہیں بھیجی جا سکی۔ دوبارہ کوشش کریں۔'))}}}
 const label=c('Record voice note','آواز ریکارڈ کریں')
 return <div className="min-w-0">
 {mode==='idle'&&<button type="button" aria-label={label} title={label} disabled={disabled} onClick={()=>void record()} className="grid size-11 place-items-center rounded-full border border-[#DCDDD5] text-[#3044EE] disabled:opacity-50"><Mic className="size-5"/></button>}
 {mode==='permission'&&<p className="text-xs">{c('Allow microphone access…','مائیک کی اجازت دیں…')}</p>}
 {mode==='recording'&&<div className="flex items-center gap-2"><span className="animate-pulse rounded-full bg-red-600 size-2"/><span className="text-sm tabular-nums">{duration}s / 90s</span><button type="button" aria-label={c('Stop recording','ریکارڈنگ روکیں')} onClick={stop} className="grid size-10 place-items-center rounded-full bg-[#161822] text-white"><Square className="size-4"/></button></div>}
 {['preview','sending'].includes(mode)&&<div className="flex flex-wrap items-center gap-2">{url&&<audio controls src={url} className="h-10 max-w-full w-52"/>}<button type="button" aria-label={c('Discard voice note','آواز حذف کریں')} disabled={mode==='sending'} onClick={()=>{setBlob(null);setMode('idle')}} className="grid size-10 place-items-center rounded-full border"><Trash2 className="size-4"/></button><button type="button" disabled={disabled||mode==='sending'} onClick={()=>void send()} className="flex min-h-10 items-center gap-2 rounded-full bg-[#3044EE] px-4 font-bold text-sm text-white"><Send className="size-4"/>{c('Send voice','آواز بھیجیں')}</button></div>}
 {error&&<p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
 </div>
}
