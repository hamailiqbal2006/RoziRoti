import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getSupabaseClient } from '../../lib/supabase'
import { AuthCaptcha } from './AuthCaptcha'
import { captchaEnabled } from '../../lib/captcha'
import { normalizePakistaniPhone } from '../../lib/phoneAuth'

export function PhoneOtp({initialPhone='',signupData,onVerified}:{initialPhone?:string;signupData?:Record<string,unknown>;onVerified:()=>void}){
 const {i18n}=useTranslation();const c=(en:string,ur:string)=>i18n.language==='ur'?ur:en
 const [phone,setPhone]=useState(initialPhone),[sentTo,setSentTo]=useState(''),[code,setCode]=useState(''),[error,setError]=useState(''),[pending,setPending]=useState(false),[retryAt,setRetryAt]=useState(0),[now,setNow]=useState(()=>Date.now())
 const [captchaToken,setCaptchaToken]=useState(''),[captchaAttempt,setCaptchaAttempt]=useState(0)
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[])
 const remaining=Math.max(0,Math.ceil((retryAt-now)/1000))
 const send=async()=>{if(pending||remaining||(captchaEnabled&&!captchaToken))return;setError('');const normalized=normalizePakistaniPhone(phone);if(!normalized){setError(c('Enter a valid Pakistani mobile number.','درست پاکستانی موبائل نمبر لکھیں۔'));return}
  setPending(true);try{const {error}=await getSupabaseClient().auth.signInWithOtp({phone:normalized,options:{shouldCreateUser:!!signupData,captchaToken:captchaToken||undefined,...(signupData?{data:{...signupData,phone:normalized}}:{})}})
   if(error)throw error;setSentTo(normalized);setCode('');setRetryAt(Date.now()+60000);setNow(Date.now())
  }catch{setError(c('Could not send a code. Check your number and try again later.','کوڈ نہیں بھیجا جا سکا۔ نمبر چیک کریں اور بعد میں کوشش کریں۔'))}finally{setPending(false);setCaptchaToken('');setCaptchaAttempt(n=>n+1)}}
 const submit=async(e:FormEvent)=>{e.preventDefault();if(!sentTo){await send();return}if(!/^\d{6}$/.test(code)){setError(c('Enter the six-digit code.','چھ ہندسوں والا کوڈ لکھیں۔'));return}setPending(true);setError('');try{const {data,error}=await getSupabaseClient().auth.verifyOtp({phone:sentTo,token:code,type:'sms'});if(error||!data.session)throw error??new Error('No session');onVerified()}catch{setError(c('Invalid or expired code. Try again or request another.','کوڈ غلط ہے یا اس کی مدت ختم ہو گئی ہے۔ دوبارہ کوشش کریں۔'))}finally{setPending(false)}}
 const field='min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-white px-4 text-base'
 return <form onSubmit={e=>void submit(e)} noValidate className="space-y-4">
  <label className="grid gap-2 font-bold">{c('Mobile number','موبائل نمبر')}<input className={field} dir="ltr" type="tel" autoComplete="tel" value={phone} disabled={!!sentTo||pending} onChange={e=>setPhone(e.target.value)} placeholder="0300 1234567"/></label>
  {!!sentTo&&<><p role="status" className="text-sm">{c('Enter the code sent to','اس نمبر پر بھیجا گیا کوڈ لکھیں')} <b dir="ltr">{sentTo}</b></p><label className="grid gap-2 font-bold">{c('Verification code','تصدیقی کوڈ')}<input autoComplete="one-time-code" inputMode="numeric" dir="ltr" maxLength={6} className={field+' tracking-widest'} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label></>}
  <AuthCaptcha onToken={setCaptchaToken} attempt={captchaAttempt}/>
  {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
  <button type="submit" disabled={pending||(!sentTo&&(remaining>0||(captchaEnabled&&!captchaToken)))} className="min-h-12 w-full rounded-full bg-[#3044EE] font-bold text-white disabled:opacity-50">{pending?c('Please wait…','انتظار کریں…'):sentTo?c('Verify code','کوڈ کی تصدیق'):c('Send code','کوڈ بھیجیں')}</button>
  {!!sentTo&&<div className="flex flex-wrap justify-between gap-3 text-sm font-bold text-[#3044EE]"><button type="button" disabled={pending||remaining>0||(captchaEnabled&&!captchaToken)} onClick={()=>void send()} className="min-h-11 disabled:opacity-50">{remaining?c('Resend in '+remaining+'s',remaining+' سیکنڈ بعد دوبارہ بھیجیں'):c('Resend code','کوڈ دوبارہ بھیجیں')}</button><button type="button" disabled={pending} onClick={()=>{setSentTo('');setCode('');setError('')}} className="min-h-11">{c('Change number','نمبر تبدیل کریں')}</button></div>}
 </form>
}
