import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck } from 'lucide-react'
import { useEffect, useCallback, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { RoziRotiLogo } from '../components/brand/RoziRotiLogo'
import { useApp } from '../context/useApp'
import { getAreasForCity, PAKISTAN_CITIES } from '../data/catalog'
import { setAppLanguage, type SupportedLanguage } from '../i18n'
import { DEMO_CREDENTIALS } from '../services/demoStore'
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'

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
    <div className="grid min-h-dvh grid-cols-1 bg-[#F6F6F1] text-[#161822] lg:grid-cols-12">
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

          <h1 className="rr-display-section mt-12 text-[#FFFFFF]">{title}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FFFFFF]/85 sm:text-base">
            {subtitle}
          </p>
        </div>

        <div className="mt-10 border-t border-[#FFFFFF]/20 pt-6 text-xs">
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

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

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
    setError(null)
    setSubmitting(true)
    try {
      const { user } = await signIn(targetEmail, targetPassword)
      handleRedirectAfterAuth(user.role)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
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

        <form onSubmit={onSubmit} className="space-y-4">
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

          {error && (
            <p role="alert" className="rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822] disabled:opacity-60"
          >
            <span>{submitting ? t('auth.signingIn') : t('auth.signInBtn')}</span>
            <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
          </button>
        </form>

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
  const { t, i18n } = useTranslation()
  const { signUp, consumeAuthIntent } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isUrdu = i18n.language === 'ur'

  const initialRole =
    defaultRole ?? (searchParams.get('role') === 'worker' ? 'worker' : 'customer')

  const [role, setRole] = useState<'customer' | 'worker'>(initialRole)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [cityId, setCityId] = useState(PAKISTAN_CITIES[0].id)
  const [areaId, setAreaId] = useState(getAreasForCity(PAKISTAN_CITIES[0].id)[0].id)
  const [error, setError] = useState<string | null>(null)
  const [confirmationSent, setConfirmationSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const cityAreas = getAreasForCity(cityId)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (password.length < 6) {
      setError(t('auth.passwordMin'))
      return
    }
    setSubmitting(true)
    try {
      const result = await signUp({
        fullName,
        email,
        password,
        role,
        cityId,
        areaId,
        phone,
      })
      if (result.requiresEmailConfirmation) {
        setConfirmationSent(true)
        return
      }
      const intent = consumeAuthIntent()
      if (role === 'worker') {
        navigate('/worker/onboarding', { replace: true })
      } else if (intent?.redirectTo) {
        navigate(intent.redirectTo, { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.')
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmationSent) {
    return (
      <AuthShell title={isUrdu ? 'اپنا ای میل چیک کریں۔' : 'Check your email.'} subtitle={isUrdu ? 'اکاؤنٹ کی تصدیق کریں اور پھر لاگ ان کریں۔' : 'Confirm your new account, then continue to Rozi Roti.'}>
        <div role="status" className="space-y-5 rounded-3xl border border-[#DCDDD5] bg-white p-6">
          <ShieldCheck className="h-10 w-10 text-[#3044EE]" aria-hidden="true" />
          <p className="text-sm leading-relaxed">{isUrdu ? 'تصدیقی لنک کے لیے اپنا ان باکس اور اسپیم فولڈر دیکھیں۔' : 'Look for the confirmation link in your inbox or spam folder.'}</p>
          <Link to="/auth/sign-in" className="flex min-h-12 items-center justify-center rounded-full bg-[#3044EE] px-5 text-sm font-bold text-white">{t('auth.signInBtn')}</Link>
          <button type="button" onClick={() => setConfirmationSent(false)} className="min-h-11 text-sm font-semibold text-[#3044EE] underline">{isUrdu ? 'ای میل درست کریں' : 'Change email address'}</button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={role === 'worker' ? t('auth.signUpWorkerTitle') : t('auth.signUpCustomerTitle')}
      subtitle={t('auth.signUpSubtitle')}
    >
      <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] p-1">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`min-h-11 rounded-full px-4 text-xs font-bold transition-colors sm:text-sm ${
              role === 'customer' ? 'bg-[#3044EE] text-[#FFFFFF]' : 'text-[#161822]'
            }`}
          >
            {t('auth.roleCustomer')}
          </button>
          <button
            type="button"
            onClick={() => setRole('worker')}
            className={`min-h-11 rounded-full px-4 text-xs font-bold transition-colors sm:text-sm ${
              role === 'worker' ? 'bg-[#DBF86D] text-[#161822]' : 'text-[#161822]'
            }`}
          >
            {t('auth.roleWorker')}
          </button>
        </div>

        <div>
          <label
            htmlFor="signup-name"
            className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
          >
            {t('auth.fullName')}
          </label>
          <input
            id="signup-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="signup-email"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('auth.email')}
            </label>
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="signup-phone"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('auth.phoneOptional')}
            </label>
            <input
              id="signup-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="signup-city"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('auth.city')}
            </label>
            <select
              id="signup-city"
              value={cityId}
              onChange={(e) => {
                const nextCity = e.target.value
                setCityId(nextCity)
                setAreaId(getAreasForCity(nextCity)[0]?.id ?? '')
              }}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(`cities.${c.id}`, { defaultValue: c.name })}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="signup-area"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('auth.neighborhood')}
            </label>
            <select
              id="signup-area"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
            >
              {cityAreas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="signup-password"
            className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
          >
            {t('auth.password')}
          </label>
          <input
            id="signup-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('auth.passwordMin')}
            className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822] disabled:opacity-60"
        >
          <span>
            {submitting
              ? t('auth.creating')
              : role === 'worker'
                ? t('auth.continueWorker')
                : t('auth.createCustomer')}
          </span>
          <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
        </button>

        <p className="text-sm text-[#757781]">
          {t('auth.alreadyRegistered')}{' '}
          <Link to="/auth/sign-in" className="font-bold text-[#3044EE] underline underline-offset-4">
            {t('auth.signInBtn')}
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { requestPasswordReset } = useApp()
  const [email, setEmail] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const res = await requestPasswordReset(email)
      setStatusMessage(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset request.')
    }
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
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
        >
          <KeyRound className="h-4 w-4" />
          <span>{t('auth.sendReset')}</span>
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

