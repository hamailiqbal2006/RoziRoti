import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {captchaEnabled} from '../../lib/captcha'
type Turnstile = {render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void}
let loader:Promise<Turnstile>|undefined
function loadWidget():Promise<Turnstile> {
  if(loader)return loader
  loader=new Promise<Turnstile>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async=true
    script.onload=()=>{
      const api=(window as unknown as {turnstile?:Turnstile}).turnstile
      if(api)resolve(api);else reject(new Error('CAPTCHA unavailable'))
    }
    script.onerror=()=>{script.remove();reject(new Error('CAPTCHA unavailable'))}
    document.head.append(script)
  }).catch(e=>{loader=undefined;throw e})
  return loader
}
export function AuthCaptcha({onToken,attempt}:{onToken:(token:string)=>void;attempt:number}) {
  const {i18n}=useTranslation()
  const host=useRef<HTMLDivElement>(null)
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  const ur=i18n.language==='ur'
  useEffect(()=>{
    if(!captchaEnabled)return
    let cancelled=false, id:string|undefined, api:Turnstile|undefined
    onToken('')
    void loadWidget().then(widget=>{
      if(cancelled||!host.current)return
      setFailed(false)
      api=widget
      id=widget.render(host.current,{
        sitekey:import.meta.env.VITE_TURNSTILE_SITE_KEY,
        theme:'light',size:'flexible',language:'auto',
        callback:(token:string)=>onToken(token),
        'expired-callback':()=>onToken(''),
        'error-callback':()=>{onToken('');setFailed(true)}
      })
    }).catch(()=>{if(!cancelled)setFailed(true)})
    return ()=>{cancelled=true;if(id)api?.remove(id)}
  },[attempt,retry,onToken,ur])
  if(!captchaEnabled)return null
  return <div><div ref={host}/>{failed&&<button type="button" onClick={()=>setRetry(n=>n+1)} className="min-h-11 text-sm font-bold text-[#3044EE]">{ur?'دوبارہ تصدیق کریں':'Retry security check'}</button>}</div>
}
