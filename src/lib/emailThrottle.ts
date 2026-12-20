import { useEffect, useState } from 'react'

export const EMAIL_COOLDOWN_MS = 120_000
export const EMAIL_WINDOW_MS = 3_600_000
export const EMAIL_WINDOW_MAX = 3

export function remainingEmailWait(attempts: number[], now: number): number {
  const valid = attempts.filter(t => Number.isFinite(t) && t <= now && t > now - EMAIL_WINDOW_MS).sort((a,b)=>a-b)
  const last = valid.at(-1) ?? -Infinity
  const windowEnd = valid.length >= EMAIL_WINDOW_MAX ? valid[valid.length-EMAIL_WINDOW_MAX] + EMAIL_WINDOW_MS : 0
  return Math.max(0, Math.ceil((Math.max(last + EMAIL_COOLDOWN_MS, windowEnd)-now)/1000))
}

const memory = new Map<string,number[]>()
function storageKey(email:string) {
  // Local UX only; normalized address is not stored in clear text.
  let hash=2166136261
  for(const c of email.trim().toLowerCase()) hash=Math.imul(hash ^ c.charCodeAt(0),16777619)
  return 'rr_email_attempts_'+(hash>>>0).toString(16)
}
function read(key:string):number[] {
  try { const raw=localStorage.getItem(key); if(raw){ const a:unknown=JSON.parse(raw); if(Array.isArray(a))return a.filter((x):x is number=>typeof x==='number') } } catch { /* private browsing */ }
  return memory.get(key)??[]
}
export function useEmailThrottle(email:string,enabled:boolean) {
  const key=storageKey(email)
  const [clock,setClock]=useState(Date.now)
  useEffect(()=>{
    const tick=()=>setClock(Date.now())
    tick()
    const timer=window.setInterval(tick,1000)
    window.addEventListener('storage',tick)
    return ()=>{clearInterval(timer);window.removeEventListener('storage',tick)}
  },[])
  const remaining=enabled&&email.trim()?remainingEmailWait(read(key),clock):0
  const begin=()=>{
    if(!enabled)return true
    const now=Date.now(), history=read(key)
    if(remainingEmailWait(history,now)>0){setClock(now);return false}
    const next=[...history.filter(t=>t<=now&&t>now-EMAIL_WINDOW_MS),now]
    memory.set(key,next)
    try{localStorage.setItem(key,JSON.stringify(next))}catch{ /* local fallback */ }
    setClock(now)
    return true
  }
  return {remaining,begin}
}
export function formatWait(seconds:number) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
