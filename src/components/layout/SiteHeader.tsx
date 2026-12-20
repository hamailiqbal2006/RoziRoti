import { LogOut, Menu, MessageSquare, Shield, User, X, Settings } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { setAppLanguage, type SupportedLanguage } from '../../i18n'
import { RoziRotiLogo } from '../brand/RoziRotiLogo'

interface SiteHeaderProps {
  /**
   * Controls progressive visibility on the homepage scroll-driven wordmark reveal.
   * When omitted (all inner routes), navbar is fully visible and sticky immediately.
   */
  scrollRevealProgress?: number
  hideLogoSlot?: boolean
}

export function SiteHeader({
  scrollRevealProgress = 1,
  hideLogoSlot = false,
}: SiteHeaderProps) {
  const { t, i18n } = useTranslation()
  const { currentUser, messages, signOut } = useApp()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const currentLang: SupportedLanguage = i18n.language === 'ur' ? 'ur' : 'en'
  const unreadCount = currentUser
    ? messages.filter((m) => !m.readBy.includes(currentUser.id)).length
    : 0

  const dashboardPath =
    currentUser?.role === 'worker'
      ? '/worker/dashboard'
      : currentUser?.role === 'admin'
        ? '/admin'
        : '/dashboard'

  // Progressive pill formation: 0 -> hidden on initial 100svh brand screen; 0.35 -> 1.0 fades in cleanly
  const barOpacity = Math.max(0, Math.min(1, (scrollRevealProgress - 0.35) / 0.55))
  const actionsOpacity = Math.max(0, Math.min(1, (scrollRevealProgress - 0.55) / 0.45))
  const isInteractive = scrollRevealProgress >= 0.4

  const LanguageSwitch = (
    <button type="button" dir="ltr"
      aria-label={currentLang === 'en' ? 'Switch to Urdu' : 'Switch to English'}
      onClick={() => void setAppLanguage(currentLang === 'en' ? 'ur' : 'en')}
      className="inline-flex min-h-11 items-center rounded-full border border-[#DCDDD5] bg-[#F6F6F1] p-0.5">
      <span className={`rounded-full px-3 py-2 text-xs font-bold ${currentLang === 'en' ? 'bg-[#3044EE] text-white' : 'text-[#161822]'}`}>EN</span>
      <span lang="ur" className={`rounded-full px-3 py-2 text-xs font-bold ${currentLang === 'ur' ? 'bg-[#3044EE] text-white' : 'text-[#161822]'}`}>اردو</span>
    </button>
  )

  return (
    <>
      <div
        className={`fixed inset-x-0 top-0 z-50 px-[4%] pt-3 sm:pt-4 ${
          isInteractive ? 'pointer-events-none' : 'pointer-events-none'
        }`}
      >
        <header
          style={{
            opacity: barOpacity,
            transform: `translate3d(0, ${((1 - barOpacity) * -10).toFixed(1)}px, 0)`,
          }}
          className={`mx-auto flex h-[64px] max-w-[1440px] items-center justify-between gap-1.5 rounded-full border border-[#DCDDD5] bg-[#FFFFFF]/95 px-4 shadow-[0_10px_30px_-14px_rgba(22,24,34,0.16)] backdrop-blur-md transition-opacity sm:px-6 ${
            isInteractive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Logo slot (naturally left in EN LTR, right in UR RTL) */}
          <Link
            to="/"
            className="inline-flex min-h-11 items-center focus-visible:outline-[#3044EE]"
          >
            <span className={hideLogoSlot ? 'opacity-0' : 'opacity-100 transition-opacity duration-150'}>
              <RoziRotiLogo theme="light" size="md" markNavSlot />
            </span>
          </Link>

          {/* Desktop Actions */}
          <nav
            aria-label="Primary navigation"
            style={{ opacity: actionsOpacity }}
            className="hidden items-center gap-3 md:flex"
          >
            <Link
              to="/worker"
              className="rounded-full px-4 py-2 text-sm font-medium text-[#161822] transition-colors hover:bg-[#F6F6F1] hover:text-[#3044EE]"
            >
              {t('nav.forProfessionals')}
            </Link>

            {LanguageSwitch}

            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/messages"
                  aria-label={t('nav.messages')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#161822] hover:border-[#3044EE]"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#3044EE]" />
                  <span>{t('nav.messages')}</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#DBF86D] px-1.5 py-0.5 text-[10px] font-bold text-[#161822]">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to={dashboardPath}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#3044EE] px-4 py-2 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822]"
                >
                  {currentUser.role === 'admin' ? (
                    <Shield className="h-3.5 w-3.5" />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                  <span className="max-w-[120px] truncate">{currentUser.fullName}</span>
                </Link>
                <Link to="/settings" aria-label={t('dashboard.settings')} className="grid size-10 place-items-center rounded-full border border-[#DCDDD5]"><Settings className="size-4"/></Link>
                <button
                  type="button"
                  onClick={() => {
                    void signOut().then(() => navigate('/', { replace: true }))
                  }}
                  aria-label={t('nav.signOut')}
                  className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[#DCDDD5] text-[#161822] hover:border-[#3044EE]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/auth/sign-in"
                className="inline-flex min-h-10 items-center rounded-full bg-[#3044EE] px-5 py-2 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822]"
              >
                {t('nav.signIn')}
              </Link>
            )}
          </nav>

          {/* Mobile Controls: [rozi roti.]   [EN / اردو] [Sign in] (+ menu when signed in or extra links) */}
          <div
            style={{ opacity: actionsOpacity }}
            className="flex items-center gap-1 md:hidden"
          >
            {LanguageSwitch}

            {currentUser ? (
              <Link
                to={dashboardPath}
                className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[#3044EE] px-3 py-1.5 text-xs font-bold text-[#FFFFFF]"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden min-[420px]:inline max-w-[68px] truncate">{currentUser.fullName.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link
                to="/auth/sign-in"
                className="inline-flex min-h-9 items-center rounded-full bg-[#3044EE] px-2.5 py-1.5 text-xs font-bold text-[#FFFFFF]"
              >
                {t('nav.signIn')}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('nav.openMenu')}
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[#DCDDD5] bg-[#F6F6F1] text-[#161822]"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>
      </div>

      {/* Accessible Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[75] flex flex-col justify-between bg-[#161822] p-6 text-[#FFFFFF] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div>
            <div className="flex items-center justify-between border-b border-[#FFFFFF]/15 pb-4">
              <RoziRotiLogo theme="dark" size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#FFFFFF]/25 text-[#FFFFFF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav
              className="mt-8 flex flex-col gap-5"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Link to="/marketplace" className="font-display text-2xl font-bold hover:text-[#DBF86D]">
                {t('nav.exploreServices')}
              </Link>
              <Link to="/worker" className="font-display text-2xl font-bold hover:text-[#DBF86D]">
                {t('nav.forProfessionals')}
              </Link>
              {currentUser ? (
                <>
                  <Link to={dashboardPath} className="font-display text-2xl font-bold text-[#DBF86D]">
                    {t('nav.dashboard')} ({currentUser.fullName})
                  </Link>
                  <Link to="/settings" className="font-display text-2xl font-bold hover:text-[#DBF86D]">{t('dashboard.settings')}</Link>
                  <Link to="/messages" className="font-display text-2xl font-bold hover:text-[#DBF86D]">
                    {t('nav.messages')} {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/auth/sign-in" className="font-display text-2xl font-bold hover:text-[#DBF86D]">
                    {t('nav.signIn')}
                  </Link>
                  <Link to="/auth/sign-up" className="font-display text-2xl font-bold text-[#DBF86D]">
                    {t('auth.createAccount')}
                  </Link>
                </>
              )}
            </nav>
          </div>

          <div className="space-y-3 border-t border-[#FFFFFF]/15 pt-5">
            {LanguageSwitch}
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  void signOut().then(() => navigate('/', { replace: true }))
                }}
                className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#DBF86D] text-sm font-bold text-[#161822]"
              >
                {t('nav.signOut')}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

