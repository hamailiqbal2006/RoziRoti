import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { RoziRotiLogo } from '../brand/RoziRotiLogo'

const CURRENT_YEAR = new Date().getFullYear()

interface SiteFooterProps {
  onReplayIntro?: () => void
}

export function SiteFooter({ onReplayIntro }: SiteFooterProps) {
  const { t,i18n } = useTranslation()
  const { currentUser, isDemoMode } = useApp()

  const accountLink = currentUser
    ? currentUser.role === 'worker'
      ? '/worker/dashboard'
      : currentUser.role === 'admin'
        ? '/admin'
        : '/dashboard'
    : '/auth/sign-in'

  return (
    <footer className="bg-[#161822] text-[#FFFFFF]">
      <div className="mx-auto max-w-[1440px] px-[4%] pt-14 pb-10 sm:pt-20">
        <div className="grid grid-cols-1 gap-10 border-b border-[#FFFFFF]/12 pb-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <RoziRotiLogo theme="dark" size="lg" />

            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="mt-5 inline-flex min-h-10 items-center rounded-full border border-[#FFFFFF]/25 px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#DBF86D] hover:text-[#DBF86D]"
              >
                {t('intro.replay')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#FFFFFF]/55 uppercase">
                Rozi Roti
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/marketplace" className="hover:text-[#DBF86D]">
                    {t('nav.exploreServices')}
                  </Link>
                </li>
                <li>
                  <Link to="/worker" className="hover:text-[#DBF86D]">
                    {t('nav.forProfessionals')}
                  </Link>
                </li>
                <li>
                  <Link to="/worker/register" className="font-semibold text-[#DBF86D] hover:underline">
                    {t('footer.createWorkerProfile')}
                  </Link>
                </li>
                {currentUser&&<li><Link to="/settings" className="hover:text-[#DBF86D]">{t('dashboard.settings')}</Link></li>}
                <li>
                  <Link to={accountLink} className="hover:text-[#DBF86D]">
                    {currentUser ? t('nav.dashboard') : t('nav.signIn')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold tracking-wider text-[#FFFFFF]/55 uppercase">
                {t('footer.helpSupport')}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/help" className="hover:text-[#DBF86D]">
                    {t('footer.helpSupport')}
                  </Link>
                </li>
                <li><Link to="/faq" className="hover:text-[#DBF86D]">{i18n.language==='ur'?'اکثر پوچھے گئے سوالات':'FAQs'}</Link></li>
                <li>
                  <Link to="/contact" className="hover:text-[#DBF86D]">
                    {t('footer.contact')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold tracking-wider text-[#FFFFFF]/55 uppercase">
                {t('footer.privacy')}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/privacy" className="hover:text-[#DBF86D]">
                    {t('footer.privacy')}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-[#DBF86D]">
                    {t('footer.terms')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-3 text-xs text-[#FFFFFF]/60 sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} Rozi Roti.</p>
          <p className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#DBF86D]" />
            {isDemoMode ? t('footer.demoIndicator') : t('footer.liveIndicator')}
          </p>
        </div>
      </div>
      <div className="flex justify-center overflow-hidden px-[4%] pb-7 sm:pb-12" aria-hidden="true"><RoziRotiLogo theme="dark" size="footer"/></div>
    </footer>
  )
}

