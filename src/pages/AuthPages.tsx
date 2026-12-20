import { CommunicationPreference } from '../components/auth/CommunicationPreference'
import { VerificationComingSoon } from '../components/auth/VerificationComingSoon'
import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck } from 'lucide-react'
import { useEffect, useCallback, useState, useRef, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { RotiProgress } from '../components/brand/RotiProgress'
import { LocationFields } from '../components/location/LocationFields'
import { RoziRotiLogo } from '../components/brand/RoziRotiLogo'
import { useApp } from '../context/useApp'
import { getAreasForCity, PAKISTAN_CITIES } from '../data/catalog'
import { setAppLanguage, type SupportedLanguage } from '../i18n'
import { DEMO_CREDENTIALS } from '../services/demoStore'
import { AuthCaptcha } from '../components/auth/AuthCaptcha'
import { captchaEnabled } from '../lib/captcha'
import { useEmailThrottle, formatWait } from '../lib/emailThrottle'
import { PhoneOtp } from '../components/auth/PhoneOtp'
import { normalizePakistaniPhone } from '../lib/phoneAuth'
import { getSupabaseClient, isSupabaseConfigured, isPhoneAuthEnabled } from '../lib/supabase'

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  const { t, i18n } = useTranslation()
  const currentLang: SupportedLanguage = i18n.language === 'ur' ? 'ur' : 'en'
  const isUrdu = currentLang === 'ur'

  return (
    <div className="grid min-h-dvh content-start grid-cols-1 bg-[#F6F6F1] text-[#161822] lg:grid-cols-12 lg:content-stretch">
      <aside className="flex flex-col justify-between bg-[#3044EE] p-6 text-[#FFFFFF] sm:p-10 lg:col-span-5 lg:p-14">
        <div>
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="inline-flex items-center">
              <RoziRotiLogo theme="dark" size="md" />
            </Link>
            <button type="button"
              aria-label={isUrdu ? 'Switch to English' : 'Switch to Urdu'}
              onClick={() => void setAppLanguage(isUrdu ? 'en' : 'ur')}
              className="inline-flex min-h-11 items-center rounded-full bg-[#FFFFFF]/15 p-1"
              dir="ltr">
              <span className={`rounded-full px-3 py-2 text-xs font-bold ${!isUrdu ? 'bg-[#DBF86D] text-[#161822]' : 'text-white'}`}>EN</span>
              <span className={`rounded-full px-3 py-2 text-xs font-bold ${isUrdu ? 'bg-[#DBF86D] text-[#161822]' : 'text-white'}`}>اردو</span>
            </button>
          </div>

          <h1 className="rr-display-section mt-8 text-[#FFFFFF] lg:mt-12">{title}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FFFFFF]/85 sm:text-base">
            {subtitle}
          </p>
        </div>

        <div className="mt-6 border-t border-[#FFFFFF]/20 pt-4 text-xs lg:mt-10 lg:pt-6">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 font-bold text-[#DBF86D] hover:underline"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isUrdu ? 'rotate-180' : ''}`} />
            <span>{t('auth.returnMarketplace')}</span>
          </Link>
        </div>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7 lg:p-16">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}

export function SignInPage() {
  const { t, i18n } = useTranslation()
  const { signIn, isDemoMode, authIntent, consumeAuthIntent, currentUser, currentWorkerProfile, isLoadingAuth } = useApp()
  const navigate = useNavigate()
  const routerLocation = useLocation()
  const stateRedirect = (routerLocation.state as { redirectTo?: string } | null)?.redirectTo
  const isUrdu = i18n.language === 'ur'

  const [phoneMode,setPhoneMode]=useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const busy=useRef(false)
  const [captchaToken,setCaptchaToken]=useState('')
  const [captchaAttempt,setCaptchaAttempt]=useState(0)

  const handleRedirectAfterAuth = useCallback((role: 'customer' | 'worker' | 'admin', needsOnboarding = false) => {
    const intent = consumeAuthIntent()
    const target = intent?.redirectTo ?? stateRedirect
    if (target?.startsWith('/') && !target.startsWith('//') && !target.startsWith('/auth/')) {
      navigate(target, { replace: true })
      return
    }
    if (role === 'worker') navigate(needsOnboarding ? '/worker/onboarding' : '/worker/dashboard', { replace: true })
    else if (role === 'admin') navigate('/admin', { replace: true })
    else navigate('/dashboard', { replace: true })
  }, [consumeAuthIntent, stateRedirect, navigate])

  // An email confirmation link can create a session before credentials are entered.
  useEffect(() => {
    if (!isDemoMode && !isLoadingAuth && !submitting && currentUser && !currentUser.suspended) {
      handleRedirectAfterAuth(currentUser.role, currentUser.role === 'worker' && !currentWorkerProfile)
    }
  }, [isDemoMode, isLoadingAuth, submitting, currentUser, currentWorkerProfile, handleRedirectAfterAuth])

  const submitCredentials = async (targetEmail: string, targetPassword: string) => {
    if(busy.current || (captchaEnabled&&!captchaToken))return
    busy.current=true
    setError(null)
    setSubmitting(true)
    try {
      const { user } = await signIn(targetEmail, targetPassword, captchaToken||undefined)
      handleRedirectAfterAuth(user.role)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      busy.current=false;setCaptchaToken('');setCaptchaAttempt(n=>n+1)
      setSubmitting(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submitCredentials(email, password)
  }

  return (
    <AuthShell title={t('auth.signInTitle')} subtitle={t('auth.signInSubtitle')}>
      <div className="space-y-6">
        {authIntent && (
          <div className="rounded-2xl bg-[#DBF86D] px-4 py-3 text-xs font-bold text-[#161822]">
            {t('auth.intentSaved')}
          </div>
        )}

        {isPhoneAuthEnabled&&<div className="flex gap-2 rounded-full border border-[#DCDDD5] bg-white p-1"><button type="button" aria-pressed={!phoneMode} onClick={()=>setPhoneMode(false)} className={'min-h-11 flex-1 rounded-full font-bold '+(!phoneMode?'bg-[#DBF86D]':'')}>{isUrdu?'ای میل':'Email'}</button><button type="button" aria-pressed={phoneMode} onClick={()=>setPhoneMode(true)} className={'min-h-11 flex-1 rounded-full font-bold '+(phoneMode?'bg-[#DBF86D]':'')}>{isUrdu?'موبائل نمبر':'Mobile number'}</button></div>}
        {phoneMode&&isPhoneAuthEnabled?<PhoneOtp onVerified={()=>{ /* Auth state listener redirects the verified session. */ }}/>:<form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="signin-email"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('auth.email')}
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm text-[#161822]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="signin-password"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('auth.password')}
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-xs font-bold text-[#3044EE] hover:underline"
              >
                {t('auth.forgotPassword')}
              </Link>
            </div>
            <input
              id="signin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm text-[#161822]"
            />
          </div>

          <AuthCaptcha onToken={setCaptchaToken} attempt={captchaAttempt}/>
          {error && (
            <p role="alert" className="rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting||(captchaEnabled&&!captchaToken)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822] disabled:opacity-60"
          >
            <span>{submitting ? t('auth.signingIn') : t('auth.signInBtn')}</span>
            <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
          </button>
        </form>}

        <p className="text-sm text-[#757781]">
          {t('auth.newHere')}{' '}
          <Link to="/auth/sign-up" className="font-bold text-[#3044EE] underline underline-offset-4">
            {t('auth.createAccount')}
          </Link>
        </p>

        {isDemoMode && (
          <div className="rr-card p-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#161822] uppercase">
              <ShieldCheck className="h-4 w-4 text-[#3044EE]" />
              <span>{t('auth.demoTitle')}</span>
            </div>
            <p className="mt-1.5 text-xs text-[#757781]">{t('auth.demoNote')}</p>
            <div className="mt-3 space-y-2">
              {Object.entries(DEMO_CREDENTIALS).map(([key, creds]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setEmail(creds.email)
                    setPassword(creds.password)
                    void submitCredentials(creds.email, creds.password)
                  }}
                  className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 py-2 text-start text-xs font-semibold text-[#161822] transition-colors hover:border-[#3044EE]"
                >
                  <span>{creds.label}</span>
                  <span className="rounded-full bg-[#DBF86D] px-2.5 py-0.5 text-[11px] font-bold text-[#161822]">
                    {t('auth.signInBtn')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </AuthShell>
  )
}

export function SignUpPage({ defaultRole }: { defaultRole?: 'customer' | 'worker' }) {
  const {t,i18n}=useTranslation()
  const ur=i18n.language==='ur'
  const copy=(en:string,u:string)=>ur?u:en
  const {signUp,consumeAuthIntent,location,isDemoMode}=useApp()
  const navigate=useNavigate()
  const [searchParams]=useSearchParams()
  const [role,setRole]=useState<'customer'|'worker'>(defaultRole??(searchParams.get('role')==='worker'?'worker':'customer'))
  const [step,setStep]=useState(1)
  const [fullName,setFullName]=useState('')
  const [phone,setPhone]=useState('')
  const [textFirst,setTextFirst]=useState(false)
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [cityId,setCityId]=useState(location.cityId??PAKISTAN_CITIES[0].id)
  const [areaId,setAreaId]=useState(location.areaId??getAreasForCity(cityId)[0]?.id??'')
  const [error,setError]=useState('')
  const [confirmationSent,setConfirmationSent]=useState(false)
  const [phoneMode,setPhoneMode]=useState(false)
  const [submitting,setSubmitting]=useState(false)
  const busy=useRef(false)
  const [captchaToken,setCaptchaToken]=useState('')
  const [captchaAttempt,setCaptchaAttempt]=useState(0)
  const [resendNotice,setResendNotice]=useState('')
  const throttle=useEmailThrottle(email,!isDemoMode)
  const resetCaptcha=()=>{setCaptchaToken('');setCaptchaAttempt(n=>n+1)}
  const waitLabel=copy('Try again in ','دوبارہ کوشش کریں: ')+formatWait(throttle.remaining)
  const resend=async()=>{
    if(busy.current||throttle.remaining||(captchaEnabled&&!captchaToken)||!throttle.begin())return
    busy.current=true;setSubmitting(true);setError('');setResendNotice('')
    try{
      const {error}=await getSupabaseClient().auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:window.location.origin+'/auth/sign-in',captchaToken:captchaToken||undefined}})
      if(error)throw error
      setResendNotice(copy('If confirmation is pending, check your inbox for a new link.','اگر تصدیق باقی ہے تو نئے لنک کے لیے ان باکس دیکھیں۔'))
    }catch{setError(copy('Could not resend. Please wait and try again.','لنک دوبارہ نہیں بھیجا جا سکا۔ انتظار کریں اور دوبارہ کوشش کریں۔'))}
    finally{busy.current=false;setSubmitting(false);resetCaptcha()}
  }
  const field='min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-white px-4 text-base'
  const submit=async(e:FormEvent)=>{
    e.preventDefault();if(busy.current)return;setError('')
    if(step===1){
      if(fullName.trim().length<2){setError(copy('Enter your name.','اپنا نام لکھیں۔'));return}
      if(!normalizePakistaniPhone(phone)){setError(copy('Enter a valid Pakistani mobile number.','درست پاکستانی موبائل نمبر لکھیں۔'));return}
      setStep(2);return
    }
    if(step===2){if(!areaId){setError(copy('Choose your area.','اپنا علاقہ منتخب کریں۔'));return}setStep(3);return}
    if(password.length<6){setError(t('auth.passwordMin'));return}
    if((captchaEnabled&&!captchaToken)||!throttle.begin())return
    busy.current=true;setSubmitting(true)
    try {
      const result=await signUp({role,fullName:fullName.trim(),phone:normalizePakistaniPhone(phone)!,textFirst,cityId,areaId,email:email.trim(),password,captchaToken:captchaToken||undefined})
      if(result.requiresEmailConfirmation){setConfirmationSent(true);return}
      const intent=consumeAuthIntent()
      navigate(role==='worker'?'/worker/onboarding':intent?.redirectTo??'/dashboard',{replace:true})
    }catch(err){
      const msg=err instanceof Error?err.message:''
      setError(/already|registered|exists/i.test(msg)?copy('This account already exists. Sign in or reset your password.','یہ اکاؤنٹ پہلے سے موجود ہے۔ سائن ان کریں یا پاس ورڈ تبدیل کریں۔'):copy('We could not create your account. Check your details and try again.','اکاؤنٹ نہیں بن سکا۔ معلومات چیک کریں اور دوبارہ کوشش کریں۔'))
    }finally{busy.current=false;setSubmitting(false);resetCaptcha()}
  }
  if(step===3&&phoneMode&&isPhoneAuthEnabled)return <AuthShell title={copy('Verify your mobile number','موبائل نمبر کی تصدیق کریں')} subtitle={copy('Create your account without an email address.','ای میل کے بغیر اپنا اکاؤنٹ بنائیں۔')}>
    <div className="space-y-5"><RotiProgress step={3} total={3}/><CommunicationPreference value={textFirst} onChange={setTextFirst}/>{role==='worker'&&<VerificationComingSoon/>}
    <p className="text-xs text-[#686A73]">{copy('By continuing you agree to the','آگے بڑھنے سے آپ متفق ہیں')} <Link to="/terms" target="_blank" className="underline">{copy('Terms','شرائط')}</Link> · <Link to="/privacy" target="_blank" className="underline">{copy('Privacy policy','رازداری کی پالیسی')}</Link></p>
    <PhoneOtp initialPhone={phone} signupData={{full_name:fullName.trim(),role,city_id:cityId,area_id:areaId,text_first:textFirst}} onVerified={()=>navigate('/auth/sign-in',{replace:true})}/>
    <button type="button" className="min-h-11 font-bold text-[#3044EE]" onClick={()=>setPhoneMode(false)}>{copy('Use email instead','ای میل استعمال کریں')}</button></div>
  </AuthShell>
  if(confirmationSent)return <AuthShell title={copy('Check your email.','اپنا ای میل چیک کریں۔')} subtitle={copy('Confirm your Rozi Roti account.','اپنے روزی روٹی اکاؤنٹ کی تصدیق کریں۔')}>
    <div role="status" className="space-y-5 rounded-3xl border border-[#DCDDD5] bg-white p-6"><RotiProgress step={3} total={3}/><ShieldCheck className="h-10 w-10 text-[#3044EE]"/><p className="text-sm leading-relaxed">{copy('Check your inbox and spam folder for the confirmation link. If you already have an account, sign in or reset your password.','تصدیقی لنک کے لیے ان باکس اور اسپیم فولڈر دیکھیں۔ اگر اکاؤنٹ پہلے سے موجود ہے تو سائن ان کریں یا پاس ورڈ تبدیل کریں۔')}</p><Link to="/auth/sign-in" className="flex min-h-12 items-center justify-center rounded-full bg-[#3044EE] px-5 text-sm font-bold text-white">{t('auth.signInBtn')}</Link><Link to="/auth/forgot-password" className="block text-sm font-bold text-[#3044EE] underline">{copy('Reset password','پاس ورڈ تبدیل کریں')}</Link><AuthCaptcha onToken={setCaptchaToken} attempt={captchaAttempt}/>
    {resendNotice&&<p role="status" className="text-sm">{resendNotice}</p>}
    {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
    <button type="button" disabled={submitting||throttle.remaining>0||(captchaEnabled&&!captchaToken)} onClick={()=>void resend()} className="min-h-12 w-full rounded-full border border-[#3044EE] font-bold text-[#3044EE] disabled:opacity-50">{throttle.remaining?waitLabel:copy('Resend confirmation email','تصدیقی ای میل دوبارہ بھیجیں')}</button>
    <button type="button" disabled={submitting} onClick={()=>{setConfirmationSent(false);setError('');resetCaptcha()}} className="min-h-11 text-sm font-semibold text-[#3044EE] underline">{copy('Change email address','ای میل درست کریں')}</button></div>
  </AuthShell>
  return <AuthShell title={role==='worker'?copy('Find work. Earn your rozi.','کام تلاش کریں۔ روزی کمائیں۔'):copy('Find help nearby.','اپنے قریب مدد تلاش کریں۔')} subtitle={copy('Create your account in three simple steps.','تین آسان مراحل میں اکاؤنٹ بنائیں۔')}>
    <form onSubmit={e=>void submit(e)} className="space-y-5">
      <RotiProgress step={step} total={3}/>
      {step===1&&<>
        {!defaultRole&&<div className="grid grid-cols-2 gap-2 rounded-full border border-[#DCDDD5] bg-white p-1">{(['customer','worker'] as const).map(r=><button key={r} type="button" aria-pressed={role===r} onClick={()=>setRole(r)} className={`min-h-12 rounded-full font-bold ${role===r?'bg-[#DBF86D]':'bg-white'}`}>{r==='customer'?copy('I need help','مجھے مدد چاہیے'):copy('I want work','مجھے کام چاہیے')}</button>)}</div>}
        <label className="grid gap-2 font-bold">{t('auth.fullName')}<input id="signup-name" required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} className={field}/></label>
        <label className="grid gap-2 font-bold">{copy('Mobile number','موبائل نمبر')}<input id="signup-phone" type="tel" required dir="ltr" autoComplete="tel" placeholder="0300 1234567" value={phone} onChange={e=>setPhone(e.target.value)} className={field}/></label>
      </>}
      {step===2&&<LocationFields cityId={cityId} areaId={areaId} onChange={(c,a)=>{setCityId(c);setAreaId(a)}}/>}
      {step===3&&<>
        {isPhoneAuthEnabled&&<button type="button" onClick={()=>setPhoneMode(true)} className="min-h-12 w-full rounded-full border border-[#3044EE] font-bold text-[#3044EE]">{copy('Register with mobile number instead','موبائل نمبر سے اکاؤنٹ بنائیں')}</button>}
        <label className="grid gap-2 font-bold">{t('auth.email')}<input id="signup-email" required type="email" dir="ltr" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className={field}/></label>
        <label className="grid gap-2 font-bold">{t('auth.password')}<input id="signup-password" required type="password" minLength={6} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className={field}/><span className="text-xs font-normal text-[#757781]">{t('auth.passwordMin')}</span></label>
        <CommunicationPreference value={textFirst} onChange={setTextFirst}/>
        {role==='worker'&&<VerificationComingSoon/>}
        <p className="text-xs text-[#686A73]">{copy('By creating an account you agree to the','اکاؤنٹ بنانے سے آپ متفق ہیں')} <Link to="/terms" className="underline" target="_blank">{copy('Terms','شرائط')}</Link> · <Link target="_blank" to="/privacy" className="underline">{copy('Privacy policy','رازداری کی پالیسی')}</Link></p>
      </>}
      {step===3&&<AuthCaptcha onToken={setCaptchaToken} attempt={captchaAttempt}/>}
      {step===3&&throttle.remaining>0&&<p role="status" className="text-sm text-[#686A73]">{waitLabel}</p>}
      {error&&<p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="flex items-center gap-3">
        {step>1&&<button type="button" disabled={submitting} className="min-h-12 rounded-full border border-[#DCDDD5] px-5 font-bold" onClick={()=>{setStep(s=>s-1);setError('')}}>{copy('Back','واپس')}</button>}
        <button type="submit" disabled={submitting||(step===3&&(throttle.remaining>0||(captchaEnabled&&!captchaToken)))} className="flex flex-1 min-h-12 items-center justify-center gap-2 rounded-full bg-[#3044EE] px-5 font-bold text-white disabled:opacity-50">{submitting?copy('Creating...','اکاؤنٹ بن رہا ہے...'):step===3?copy('Create account','اکاؤنٹ بنائیں'):copy('Continue','آگے بڑھیں')}<ArrowRight className={`h-4 w-4 ${ur?'rotate-180':''}`}/></button>
      </div>
      <p className="text-sm text-[#757781]">{t('auth.alreadyRegistered')} <Link to="/auth/sign-in" className="font-bold text-[#3044EE] underline">{t('auth.signInBtn')}</Link></p>
    </form>
  </AuthShell>
}

export function ForgotPasswordPage() {
  const { t,i18n } = useTranslation()
  const ur=i18n.language==='ur'
  const { requestPasswordReset,isDemoMode } = useApp()
  const [email, setEmail] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending,setPending]=useState(false)
  const busy=useRef(false)
  const [captchaToken,setCaptchaToken]=useState('')
  const [captchaAttempt,setCaptchaAttempt]=useState(0)
  const throttle=useEmailThrottle(email,!isDemoMode)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if(busy.current||(captchaEnabled&&!captchaToken)||!throttle.begin())return
    busy.current=true;setPending(true);setError(null);setStatusMessage(null)
    try {
      const res = await requestPasswordReset(email,captchaToken||undefined)
      setStatusMessage(res.message)
    } catch {
      setError(ur?'درخواست نہیں بھیجی جا سکی۔ انتظار کریں اور دوبارہ کوشش کریں۔':'Unable to send reset request. Please wait and try again.')
    }finally{busy.current=false;setPending(false);setCaptchaToken('');setCaptchaAttempt(n=>n+1)}
  }

  return (
    <AuthShell title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label
            htmlFor="forgot-email"
            className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
          >
            {t('auth.email')}
          </label>
          <input
            id="forgot-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
          />
        </div>

        <AuthCaptcha onToken={setCaptchaToken} attempt={captchaAttempt}/>
        {statusMessage && (
          <p className="rounded-2xl bg-[#DBF86D] px-4 py-3 text-xs font-bold text-[#161822]">
            {statusMessage}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending||throttle.remaining>0||(captchaEnabled&&!captchaToken)}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822] disabled:opacity-50"
        >
          <KeyRound className="h-4 w-4" />
          <span>{pending?(ur?'انتظار کریں…':'Sending…'):throttle.remaining?(ur?'دوبارہ کوشش کریں: ':'Try again in ')+formatWait(throttle.remaining):t('auth.sendReset')}</span>
        </button>

        <p className="text-sm text-[#757781]">
          <Link to="/auth/sign-in" className="font-bold text-[#3044EE] underline">
            {t('auth.backToSignIn')}
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError(t('auth.passwordMin'))
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (isSupabaseConfigured) {
      const { error } = await getSupabaseClient().auth.updateUser({ password })
      if (error) { setError(error.message); return }
      await getSupabaseClient().auth.signOut()
    } else { setError('Password reset requires a live account.'); return }
    setDone(true)
    setTimeout(() => navigate('/auth/sign-in'), 1200)
  }

  return (
    <AuthShell title={t('auth.resetTitle')} subtitle={t('auth.passwordMin')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="reset-password"
            className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
          >
            {t('auth.newPassword')}
          </label>
          <input
            id="reset-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="reset-confirm"
            className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
          >
            {t('auth.confirmPassword')}
          </label>
          <input
            id="reset-confirm"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
            {error}
          </p>
        )}
        {done && (
          <p className="rounded-2xl bg-[#DBF86D] px-4 py-3 text-xs font-bold">
            Password updated.
          </p>
        )}
        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
        >
          {t('auth.updatePassword')}
        </button>
      </form>
    </AuthShell>
  )
}

