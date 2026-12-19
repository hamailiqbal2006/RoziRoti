import { ArrowRight, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'

export function WorkerLandingPage() {
  const { t, i18n } = useTranslation()
  const { currentUser } = useApp()
  const isUrdu = i18n.language === 'ur'

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="pt-20">
        {/* Bold Electric Blue & Lime Worker Portal Hero */}
        <section className="mx-auto max-w-[1440px] px-[4%] py-8 sm:py-12">
          <div className="rounded-[28px] bg-[#3044EE] p-8 text-[#FFFFFF] sm:p-14 lg:p-20">
            <div className="grid grid-cols-1 items-end gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex rounded-full bg-[#DBF86D] px-4 py-1 text-xs font-bold text-[#161822]">
                  {t('worker.badge')}
                </span>
                <h1 className="rr-display-hero mt-5 text-[#FFFFFF]">
                  {t('worker.heroTitle1')}
                  <br />
                  <span className="text-[#DBF86D]">{t('worker.heroTitle2')}</span>
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#FFFFFF]/85 sm:text-xl">
                  {t('worker.heroSubtitle')}
                </p>

                <div className="mt-9 flex flex-wrap gap-3">
                  {currentUser?.role === 'worker' ? (
                    <Link
                      to="/worker/dashboard"
                      className="inline-flex min-h-13 items-center gap-2 rounded-full bg-[#DBF86D] px-7 text-sm font-bold text-[#161822] hover:bg-[#FFFFFF]"
                    >
                      <span>{t('worker.openWorkspace')}</span>
                      <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                    </Link>
                  ) : (
                    <Link
                      to="/worker/register"
                      className="inline-flex min-h-13 items-center gap-2 rounded-full bg-[#DBF86D] px-7 text-sm font-bold text-[#161822] hover:bg-[#FFFFFF]"
                    >
                      <span>{t('worker.registerCta')}</span>
                      <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                    </Link>
                  )}
                  <Link
                    to="/auth/sign-in"
                    className="inline-flex min-h-13 items-center rounded-full border border-[#FFFFFF]/35 px-6 text-sm font-bold text-[#FFFFFF] hover:border-[#DBF86D] hover:text-[#DBF86D]"
                  >
                    {t('worker.signInCta')}
                  </Link>
                </div>
              </div>

              {/* Abstract ascending Lime / Dark geometric columns */}
              <div
                aria-hidden="true"
                className="flex h-44 items-end justify-end gap-3 sm:h-64 lg:col-span-5"
              >
                <div className="h-[36%] w-14 rounded-t-2xl bg-[#DBF86D]/70 sm:w-18" />
                <div className="h-[58%] w-14 rounded-t-2xl bg-[#DBF86D]/85 sm:w-18" />
                <div className="h-[80%] w-14 rounded-t-2xl bg-[#DBF86D] sm:w-18" />
                <div className="h-full w-14 rounded-t-2xl bg-[#161822] sm:w-18" />
              </div>
            </div>
          </div>
        </section>

        {/* Electric Lime Benefits Strip */}
        <section className="mx-auto max-w-[1440px] px-[4%] py-4">
          <div className="grid grid-cols-1 gap-6 rounded-[24px] bg-[#DBF86D] p-8 text-[#161822] sm:p-10 md:grid-cols-3">
            {[
              'Set your own prices and inspection fees.',
              'Choose exact city neighborhoods you cover.',
              'Toggle availability on or off anytime.',
            ].map((point) => (
              <div key={point} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#161822] text-[#DBF86D]">
                  <Check className="h-4 w-4" />
                </span>
                <p className="font-display text-lg font-bold leading-snug">{point}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Workflow Cards */}
        <section className="mx-auto max-w-[1440px] px-[4%] py-14 sm:py-20">
          <h2 className="rr-display-section text-[#161822]">
            {t('worker.onboardingTitle')}
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Create your trade profile',
                desc: 'Add your profession, hands-on skills, years of experience, and optional past work photos.',
              },
              {
                num: '02',
                title: 'Select your neighborhoods',
                desc: 'Only receive requests inside the Pakistani cities and areas you actually serve.',
              },
              {
                num: '03',
                title: 'Discuss & quote transparently',
                desc: 'Message customers directly to clarify symptoms, then send a clear PKR quotation.',
              },
              {
                num: '04',
                title: 'Track active bookings',
                desc: 'See confirmed jobs on your schedule, mark work in progress, and complete cleanly.',
              },
              {
                num: '05',
                title: 'Earn customer reviews',
                desc: 'Every completed job builds authentic neighborhood trust tied to real completed work.',
              },
              {
                num: '06',
                title: 'Admin verification path',
                desc: 'Verification marks are reviewed by moderation rather than auto-assigned.',
              },
            ].map((item) => (
              <div key={item.num} className="rr-card p-7">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#3044EE] font-display text-xs font-bold text-[#FFFFFF]">
                  {item.num}
                </span>
                <h3 className="mt-4 font-display text-2xl font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#757781]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
