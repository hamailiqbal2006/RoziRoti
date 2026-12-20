import {useEffect} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'

export const SESSION_IDLE_MS=8*60*60*1000
export function useSessionActivity(client:SupabaseClient,uid:string|null) {
  useEffect(()=>{
    if(!uid)return
    const key='rr_activity_'+uid
    let local=0, signingOut=false
    const read=()=>{
      try{return Math.max(local,Number(localStorage.getItem(key))||0)}catch{return local}
    }
    const write=(now:number)=>{
      local=now
      try{localStorage.setItem(key,String(now))}catch{/* unavailable */}
    }
    const check=()=>{
      if(signingOut)return true
      const now=Date.now(), previous=read()
      if(!previous){write(now);return false}
      if(now-previous<SESSION_IDLE_MS)return false
      signingOut=true
      void client.auth.signOut({scope:'local'}).then(({error})=>{
        if(error)signingOut=false
        else {try{localStorage.removeItem(key)}catch{/* unavailable */}}
      }).catch(()=>{signingOut=false})
      return true
    }
    const activity=(event:Event)=>{
      if(!event.isTrusted||check())return
      const now=Date.now()
      if(now-read()>30_000)write(now)
    }
    check()
    const timer=window.setInterval(check,30_000)
    window.addEventListener('pointerdown',activity)
    window.addEventListener('keydown',activity)
    window.addEventListener('focus',check)
    document.addEventListener('visibilitychange',check)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('pointerdown',activity)
      window.removeEventListener('keydown',activity)
      window.removeEventListener('focus',check)
      document.removeEventListener('visibilitychange',check)
    }
  },[client,uid])
}
