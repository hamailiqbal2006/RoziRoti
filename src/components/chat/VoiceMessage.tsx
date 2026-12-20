import { useRef, useState } from 'react'
import { Play, Pause, Mic } from 'lucide-react'
import { useTranslation } from 'react-i18next'
const clock=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`
export function VoiceMessage({src,duration,mine=false}:{src:string;duration?:number;mine?:boolean}){
 const {i18n}=useTranslation(),ur=i18n.language==='ur'
 const ref=useRef<HTMLAudioElement>(null)
 const [playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[length,setLength]=useState(duration??0),[failed,setFailed]=useState(false)
 const toggle=async()=>{const audio=ref.current;if(!audio)return;if(!audio.paused){audio.pause();return}try{await audio.play();setFailed(false)}catch{setFailed(true)}}
 return <div dir="ltr" className="flex w-[242px] max-w-full items-center gap-2.5 sm:w-[285px]">
 <audio ref={ref} src={src} preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>{setPlaying(false);setPosition(0);if(ref.current)ref.current.currentTime=0}} onTimeUpdate={()=>setPosition(ref.current?.currentTime??0)} onLoadedMetadata={()=>{const d=ref.current?.duration;if(d&&Number.isFinite(d))setLength(d)}} onError={()=>setFailed(true)}/>
 <button type="button" aria-label={playing?(ur?'روکیں':'Pause voice note'):(ur?'آواز چلائیں':'Play voice note')} onClick={()=>void toggle()} className={`grid size-10 shrink-0 place-items-center rounded-full ${mine?'bg-white text-[#3044EE]':'bg-[#3044EE] text-white'}`}>{playing?<Pause className="size-4 fill-current"/>:<Play className="ms-0.5 size-4 fill-current"/>}</button>
 <div className="min-w-0 flex-1">
 <div className="relative flex h-8 items-center gap-[3px]" aria-hidden="true">{Array.from({length:32},(_,i)=><span key={i} className={`w-[3px] flex-1 rounded-full ${i/32<(length?position/length:0)?(mine?'bg-white':'bg-[#3044EE]'):(mine?'bg-white/40':'bg-[#B7BBD5]')}`} style={{height:5+((i*17+i*i*3)%24)}}/>)}
 <input aria-label={ur?'آواز میں آگے پیچھے جائیں':'Seek voice note'} type="range" min={0} max={length||1} step={0.1} value={position} onChange={e=>{if(ref.current){ref.current.currentTime=Number(e.target.value);setPosition(Number(e.target.value))}}} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:opacity-100"/></div>
 <div className="flex items-center justify-between text-[10px] font-medium"><span>{clock(playing?position:length)}</span>{failed?<span>{ur?'دوبارہ کوشش کریں':'Retry playback'}</span>:<Mic className="size-3"/>}</div>
 </div></div>
}
