import { ArrowLeft, Briefcase, CheckCircle2, MapPin, MessageSquare, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { getAreaById, getCityById } from '../data/catalog'
import { formatPkr, formatShortDate, getInitials } from '../lib/formatting'

export function ProProfilePage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    currentUser,
    workerProfiles,
    allProfiles,
    reviews,
    setAuthIntent,
    ensureConversationWithWorker,
  } = useApp()

  const isUrdu = i18n.language === 'ur'
  const worker = workerProfiles.find((wp) => wp.userId === id)
  const account = allProfiles.find((p) => p.id === id)

  if (!worker || account?.suspended) {
    return (
      <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-[4%] pt-28 pb-20">
          <div className="rr-card p-8">
            <h1 className="font-display text-3xl font-bold">{t('pro.notFound')}</h1>
            <p className="mt-3 text-sm text-[#757781]">{t('pro.notFoundDesc')}</p>
            <Link
              to="/marketplace"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#3044EE] px-6 py-2.5 text-sm font-bold text-[#FFFFFF]"
            >
              {t('pro.backToDirectory')}
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const city = getCityById(worker.cityId)
  const cityLabel = city ? t(`cities.${city.id}`, { defaultValue: city.name }) : ''
  const serviceAreas = worker.serviceAreaIds
    .map((aid) => { const area = getAreaById(aid); return area ? aid.endsWith(':all')?t('location.wholeCity'):t(`areas.${aid}`, { defaultValue: area.name }) : undefined })
    .filter(Boolean) as string[]
  const workerReviews = reviews.filter((r) => r.workerId === worker.userId)
  const avgRating =
    workerReviews.length > 0
      ? (workerReviews.reduce((acc, r) => acc + r.rating, 0) / workerReviews.length).toFixed(1)
      : null

  const handleRequestService = () => {
    const targetUrl = `/request/new?worker=${worker.userId}`
    if (!currentUser) {
      setAuthIntent({
        redirectTo: targetUrl,
        action: 'request',
        targetWorkerId: worker.userId,
      })
      navigate('/auth/sign-in')
      return
    }
    navigate(targetUrl)
  }

  const handleMessageWorker = async () => {
    if (!currentUser) {
      setAuthIntent({
        redirectTo: `/pros/${worker.userId}`,
        action: 'message',
        targetWorkerId: worker.userId,
      })
      navigate('/auth/sign-in')
      return
    }
    const conv = await ensureConversationWithWorker(worker.userId)
    navigate(`/messages/${conv.id}`)
  }

  const isSelf = currentUser?.id === worker.userId
  const isWorkerRole = currentUser?.role === 'worker'

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-[4%] pt-24 pb-16 sm:pt-28">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold text-[#161822] hover:border-[#3044EE]"
        >
          <ArrowLeft className={`h-3.5 w-3.5 ${isUrdu ? 'rotate-180' : ''}`} />
          <span>{t('pro.backToDirectory')}</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <section className="rr-card p-6 sm:p-10">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-5">
                  {worker.avatarUrl ? (
                    <img
                      src={worker.avatarUrl}
                      alt={worker.fullName}
                      className="h-20 w-20 rounded-3xl object-cover sm:h-24 sm:w-24"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-[#161822] font-display text-2xl font-bold text-[#DBF86D] sm:h-24 sm:w-24">
                      {getInitials(worker.fullName)}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          worker.available
                            ? 'bg-[#DBF86D] text-[#161822]'
                            : 'bg-[#F6F6F1] text-[#757781]'
                        }`}
                      >
                        {worker.reserved?t('pro.reserved'):worker.busy?t('pro.working'):worker.available ? t('pro.available') : t('pro.unavailable')}
                      </span>
                      {worker.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#3044EE] px-3 py-1 text-xs font-bold text-[#3044EE]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('pro.adminVerified')}
                        </span>
                      ) : (
                        <span className="rounded-full border border-[#DCDDD5] px-3 py-1 text-xs font-semibold text-[#757781]">
                          {t('pro.verificationStatus', { status: worker.verificationStatus })}
                        </span>
                      )}
                      {worker.isDemo && (
                        <span className="rounded-full border border-[#DCDDD5] bg-[#F6F6F1] px-3 py-1 text-xs font-semibold text-[#757781]">
                          {t('pro.demoProfile')}
                        </span>
                      )}
                    </div>

                    <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#161822] sm:text-5xl">
                      {worker.fullName}
                    </h1>
                    <p className="mt-1 text-base font-medium text-[#757781] sm:text-lg">
                      {worker.profession}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 rounded-3xl border border-[#DCDDD5] bg-[#F6F6F1] p-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
                    {t('marketplace.colExp')}
                  </p>
                  <p className="mt-1 font-display text-xl font-bold">
                    {t('pro.yearsExp', { count: worker.yearsExperience })}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
                    {t('pro.serviceArea')}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold">
                    <MapPin className="h-4 w-4 shrink-0 text-[#3044EE]" />
                    <span>
                      {cityLabel} ({serviceAreas.join(', ')})
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
                    {t('pro.reviewsTitle', { count: workerReviews.length })}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 font-display text-xl font-bold">
                    {avgRating ? (
                      <>
                        <Star className="h-4 w-4 fill-[#DBF86D] text-[#161822]" />
                        <span>
                          {avgRating} / 5 ({workerReviews.length})
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-semibold text-[#757781]">
                        {t('pro.noReviewsYet')}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-xs font-bold tracking-widest text-[#757781] uppercase">
                  {t('pro.about')}
                </h2>
                <p className="mt-2.5 text-base leading-relaxed text-[#161822]">
                  {worker.bio || '—'}
                </p>
              </div>

              <div className="mt-6">
                <h2 className="text-xs font-bold tracking-widest text-[#757781] uppercase">
                  {t('pro.skills')}
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {worker.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#DCDDD5] bg-[#F6F6F1] px-4 py-1.5 text-xs font-bold text-[#161822]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Portfolio */}
            <section className="rr-card p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#3044EE]" />
                <h2 className="font-display text-xl font-bold">{t('pro.portfolio')}</h2>
              </div>
              {worker.portfolio.length === 0 ? (
                <p className="mt-3 text-sm text-[#757781]">{t('pro.noPortfolio')}</p>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {worker.portfolio.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-5"
                    >
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="mb-3 h-40 w-full rounded-xl object-cover"
                        />
                      )}
                      <h3 className="font-display text-base font-bold text-[#161822]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#757781]">{item.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Reviews */}
            <section className="rr-card p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold">
                {t('pro.reviewsTitle', { count: workerReviews.length })}
              </h2>
              {workerReviews.length === 0 ? (
                <p className="mt-3 text-sm text-[#757781]">{t('pro.noReviewsDetail')}</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {workerReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="border-b border-[#DCDDD5] pb-4 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#161822]">{rev.customerName}</p>
                        <span className="text-xs text-[#757781]">
                          {formatShortDate(rev.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < rev.rating
                                ? 'fill-[#DBF86D] text-[#161822]'
                                : 'text-[#161822]/20'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-2 text-sm text-[#161822]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Action Panel */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF] shadow-xl sm:p-8">
              <span className="inline-flex rounded-full bg-[#DBF86D] px-3 py-1 text-[11px] font-bold text-[#161822] uppercase">
                {t('pro.pricingHeading')}
              </span>
              <p className="mt-4 font-display text-3xl font-bold text-[#FFFFFF]">
                {worker.startingPricePkr
                  ? t('pro.startingFrom', { price: formatPkr(worker.startingPricePkr) })
                  : t('pro.quoteOnRequest')}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#FFFFFF]/85">
                {worker.pricingNote}
              </p>

              <div className="mt-6 space-y-3">
                {isSelf ? (
                  <Link
                    to="/worker/dashboard"
                    className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#DBF86D] px-5 text-sm font-bold text-[#161822]"
                  >
                    {t('pro.manageOwnProfile')}
                  </Link>
                ) : isWorkerRole ? (
                  <p className="rounded-2xl border border-[#FFFFFF]/25 p-4 text-xs text-[#FFFFFF]/90">
                    {t('pro.workerCantBook')}
                  </p>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!worker.available}
                      onClick={handleRequestService}
                      className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#DBF86D] px-5 text-sm font-bold text-[#161822] transition-colors hover:bg-[#FFFFFF] disabled:opacity-40"
                    >
                      {t('pro.requestService')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMessageWorker()}
                      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#FFFFFF]/35 px-5 text-sm font-bold text-[#FFFFFF] transition-colors hover:border-[#DBF86D] hover:text-[#DBF86D]"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>{t('pro.messagePro', { name: worker.fullName.split(' ')[0] })}</span>
                    </button>
                  </>
                )}
              </div>

              <p className="mt-5 border-t border-[#FFFFFF]/20 pt-4 text-xs text-[#FFFFFF]/75">
                {t('pro.offlineNote')}
              </p>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

