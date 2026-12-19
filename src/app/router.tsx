import { useTranslation } from 'react-i18next'
import { Link, Route, Routes } from 'react-router-dom'
import { setAppLanguage, type SupportedLanguage } from '../i18n'
import { isSupabaseConfigured } from '../lib/supabase'

function BootstrapShell() {
  const { t, i18n } = useTranslation()
  const currentLang: SupportedLanguage = i18n.language === 'ur' ? 'ur' : 'en'
  const nextLang: SupportedLanguage = currentLang === 'en' ? 'ur' : 'en'

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rr-border)] pb-5">
          <div>
            <p className="text-lg font-bold tracking-tight text-[var(--rr-emerald)]">
              {t('brand.name')}
            </p>
            <p className="text-sm text-[var(--rr-ink)]/75">{t('brand.tagline')}</p>
          </div>
          <button
            type="button"
            onClick={() => void setAppLanguage(nextLang)}
            aria-label={t('common.languageLabel')}
            className="min-h-11 rounded-full border border-[var(--rr-border)] bg-[var(--rr-cream)] px-5 py-2 text-sm font-semibold text-[var(--rr-ink)] transition-colors hover:bg-[var(--rr-sage)]"
          >
            {t('common.languageToggle')}
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <span className="inline-block rounded-full bg-[var(--rr-gold)] px-3 py-1 text-xs font-semibold text-[var(--rr-ink)]">
            {t('phase0.badge')}
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--rr-ink)] sm:text-4xl">
            {t('phase0.title')}
          </h1>
          <p className="text-base leading-relaxed text-[var(--rr-ink)]/85">
            {t('phase0.subtitle')}
          </p>
          <p className="rounded-lg bg-[var(--rr-sage)] px-4 py-3 text-sm font-medium text-[var(--rr-emerald)]">
            {isSupabaseConfigured
              ? t('phase0.supabaseConfigured')
              : t('phase0.supabaseUnconfigured')}
          </p>
        </div>
      </div>
    </main>
  )
}

function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-6 py-12 text-center">
      <div className="w-full rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-8">
        <h1 className="text-2xl font-bold text-[var(--rr-ink)]">
          {t('common.notFoundTitle')}
        </h1>
        <p className="mt-2 text-sm text-[var(--rr-ink)]/80">
          {t('common.notFoundDescription')}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--rr-emerald)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
        >
          {t('common.backHome')}
        </Link>
      </div>
    </main>
  )
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<BootstrapShell />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
