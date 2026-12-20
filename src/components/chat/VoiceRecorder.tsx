import { useEffect, useRef, useState } from 'react'
import { Mic, Trash2, Send, LoaderCircle } from 'lucide-react'
import { useDialog } from '../feedback/useDialog'
import { useTranslation } from 'react-i18next'
export function VoiceRecorder({onSend,disabled,onActiveChange}:{onSend:(voice:{blob:Blob;duration:number})=>Promise<void>;disabled?:boolean;onActiveChange?:(active:boolean)=>void}){
 const {i18n}=useTranslation();const c=(en:string,ur:string)=>i18n.language==='ur'?ur:en
 const {ask}=useDialog()
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),start=useRef(0),timer=useRef<number>(0),mounted=useRef(true),discard=useRef(false),sendOnStop=useRef(false)
 const [mode,setMode]=useState<'idle'|'permission'|'recording'|'sending'|'retry'>('idle')
 const [duration,setDuration]=useState(0),[retry,setRetry]=useState<{blob:Blob;duration:number}|null>(null),[error,setError]=useState('')
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;discard.current=true;window.clearInterval(timer.current);if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop())}},[])
 const update=(m:typeof mode)=>{setMode(m);onActiveChange?.(m!=='idle')}
 const stop=()=>{window.clearInterval(timer.current);if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop())}
 const send=async(voice:{blob:Blob;duration:number})=>{update('sending');setError('');try{await onSend(voice);if(mounted.current){setRetry(null);update('idle')}}catch{if(mounted.current){setRetry(voice);update('retry');setError(c('Could not send. Tap send to retry.','نہیں بھیجا جا سکا۔ دوبارہ بھیجیں۔'))}}}
 const record=async()=>{
  let granted=false;try{granted=(await navigator.permissions?.query({name:'microphone' as PermissionName}))?.state==='granted'}catch{/* browser does not support querying mic permission */}
  if(!granted&&!await ask({title:c('Use your microphone?','مائیک استعمال کریں؟'),description:c('Record a voice message. Your browser will ask for permission. Nothing is sent until you tap Send.','صوتی پیغام ریکارڈ کریں۔ براؤزر اجازت مانگے گا۔ بھیجنے تک کچھ نہیں بھیجا جائے گا۔'),confirmLabel:c('Allow microphone','مائیک کی اجازت دیں')}))return
  if(!mounted.current)return
  discard.current=false;sendOnStop.current=false;setError('');update('permission')
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('unavailable')
   const media=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current||discard.current){media.getTracks().forEach(t=>t.stop());return}
   stream.current=media
   const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))
   const r=new MediaRecorder(media,mime?{mimeType:mime}:undefined),chunks:Blob[]=[];recorder.current=r
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onstop=()=>{if(!mounted.current||discard.current)return;const d=Math.min(90,Math.max(1,Math.round((Date.now()-start.current)/1000)));const blob=new Blob(chunks,{type:r.mimeType||chunks[0]?.type});if(!blob.size){update('idle');return}const voice={blob,duration:d};if(sendOnStop.current)void send(voice);else{setRetry(voice);update('retry')}}
   r.onerror=()=>{discard.current=true;stop();setError(c('Recording failed.','ریکارڈنگ نہیں ہو سکی۔'));update('idle')}
   start.current=Date.now();setDuration(0);r.start();update('recording');timer.current=window.setInterval(()=>{const d=Math.floor((Date.now()-start.current)/1000);setDuration(d);if(d>=90)stop()},250)
  }catch{stream.current?.getTracks().forEach(t=>t.stop());if(mounted.current){update('idle');void ask({title:c('Microphone unavailable','مائیک دستیاب نہیں'),description:c('Enable microphone access in your browser site settings, then try again. You can still send text.','براؤزر کی ویب سائٹ سیٹنگز میں مائیک کی اجازت دیں۔ آپ ٹیکسٹ بھیج سکتے ہیں۔'),confirmLabel:c('Got it','ٹھیک ہے'),notice:true})}}
 }
 const cancel=()=>{discard.current=true;stop();setRetry(null);setError('');update('idle')}
 return <div className={mode==='idle'?'shrink-0':'w-full min-w-0'}>
 {mode==='idle'?<button type="button" aria-label={c('Record voice note','آواز ریکارڈ کریں')} title={c('Record voice note','آواز ریکارڈ کریں')} disabled={disabled} onClick={()=>void record()} className="grid size-12 place-items-center rounded-2xl bg-[#3044EE] text-white disabled:opacity-40"><Mic className="size-5"/></button>:<div className="flex min-h-12 items-center gap-3 rounded-2xl bg-[#F1F2FA] px-2.5">
 <button type="button" aria-label={c('Discard recording','آواز حذف کریں')} disabled={mode==='sending'} onClick={cancel} className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-red-600"><Trash2 className="size-5"/></button>
 <div className="flex flex-1 min-w-0 items-center gap-2">{mode==='recording'?<><span className="size-2 rounded-full bg-red-500 animate-pulse"/><span dir="ltr" className="font-mono text-sm font-bold">{Math.floor(duration/60)}:{String(duration%60).padStart(2,'0')}</span><div aria-hidden="true" className="flex flex-1 h-7 items-center gap-[3px] overflow-hidden">{Array.from({length:30},(_,i)=><span key={i} className="flex-1 min-w-[2px] rounded-full bg-[#3044EE]/60 animate-pulse" style={{height:6+((i*17+i*i)%20),animationDelay:`${(i%7)*100}ms`}}/>)}</div></>:<span className="text-sm font-medium">{mode==='permission'?c('Allow microphone…','مائیک کی اجازت دیں…'):mode==='retry'?c('Recording ready','ریکارڈنگ تیار ہے'):c('Sending voice note…','آواز بھیج رہے ہیں…')}</span>}</div>
 <button type="button" disabled={mode==='permission'||mode==='sending'} onClick={()=>{if(mode==='recording'){sendOnStop.current=true;stop();}else if(retry)void send(retry)}} aria-label={c('Send voice note','آواز بھیجیں')} className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#3044EE] text-white disabled:opacity-50">{mode==='sending'?<LoaderCircle className="size-5 animate-spin"/>:<Send className="size-5"/>}</button></div>}
 {error&&<p role="alert" className="mt-1 max-w-[250px] text-xs text-red-700">{error}</p>}
 </div>
}
