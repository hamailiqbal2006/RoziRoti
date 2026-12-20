import { Calendar, CheckCircle2, MessageSquare, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { getAreaById, getCityById } from '../data/catalog'
import { formatPkr, formatShortDate } from '../lib/formatting'

type WorkerTab =
  | 'overview'
  | 'requests'
  | 'quotations'
  | 'jobs'
  | 'calendar'
  | 'messages'
  | 'reviews'

export function WorkerDashboardPage() {
  const { t } = useTranslation()
  const {
    currentUser,
    currentWorkerProfile,
    requests,
    quotations,
    bookings,
    conversations,
    messages,
    reviews,
    toggleWorkerAvailability,
  } = useApp()

  const [tab, setTab] = useState<WorkerTab>('overview')

  const myBookings = useMemo(
    () => bookings.filter((b) => b.workerId === currentUser?.id),
    [bookings, currentUser?.id],
  )
  const incomingRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.workerId === currentUser?.id &&
          (['Requested','Discussing','Quoted'].includes(r.status)),
      ),
    [currentUser?.id, requests],
  )
  const declinedOrCancelled = useMemo(
    () =>
      requests.filter(
        (r) => r.workerId === currentUser?.id && ['Cancelled','Rejected'].includes(r.status),
      ),
    [currentUser?.id, requests],
  )
  const myQuotations = useMemo(
    () => quotations.filter((q) => q.workerId === currentUser?.id),
    [currentUser?.id, quotations],
  )
  const activeJobs = useMemo(
    () =>
      myBookings.filter(
        (b) => b.status === 'Confirmed' || b.status === 'In progress',
      ),
    [myBookings],
  )
  const completedJobs = useMemo(
    () => myBookings.filter((b) => b.status === 'Completed'),
    [myBookings],
  )
  const myReviews = useMemo(
    () => reviews.filter((r) => r.workerId === currentUser?.id),
    [currentUser?.id, reviews],
  )
  const myConversations = useMemo(
    () =>
      conversations.filter((c) =>
        currentUser ? c.participantIds.includes(currentUser.id) : false,
      ),
    [conversations, currentUser],
  )

  const recordedCompletedTotalPkr = useMemo(
    () => completedJobs.reduce((sum, bk) => sum + (bk.agreedAmountPkr ?? 0), 0),
    [completedJobs],
  )

  if (!currentWorkerProfile) {
    return (
      <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
        <SiteHeader />
        <main className="mx-auto max-w-2xl px-[4%] pt-28 pb-20">
          <div className="rr-card p-8">
            <span className="inline-flex rounded-full bg-[#DBF86D] px-3 py-1 text-xs font-bold text-[#161822]">
              {t('worker.workspaceTag')}
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold">
              {t('worker.onboardingTitle')}
            </h1>
            <Link
              to="/worker/onboarding"
              className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#3044EE] px-7 text-sm font-bold text-[#FFFFFF]"
            >
              {t('worker.continueBtn')}
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const city = getCityById(currentWorkerProfile.cityId)
  const cityLabel = city ? t(`cities.${city.id}`, { defaultValue: city.name }) : ''

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-[4%] pt-24 pb-16 sm:pt-28">
        <div className="flex flex-col justify-between gap-4 rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF] sm:p-8 md:flex-row md:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#DBF86D] px-3 py-0.5 text-[11px] font-bold text-[#161822] uppercase">
                {t('worker.workspaceTag')}
              </span>
              <span className="rounded-full border border-[#FFFFFF]/30 px-3 py-0.5 text-[11px] font-semibold text-[#FFFFFF]">
                {currentWorkerProfile.verificationStatus === 'verified' ? (
                  <span className="inline-flex items-center gap-1 text-[#DBF86D]">
                    <CheckCircle2 className="h-3 w-3" /> {t('pro.adminVerified')}
                  </span>
                ) : (
                  t('pro.verificationStatus', { status: currentWorkerProfile.verificationStatus })
                )}
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {currentWorkerProfile.fullName}
            </h1>
            <p className="mt-1 text-sm text-[#FFFFFF]/85">
              {currentWorkerProfile.profession} · {cityLabel} (
              {currentWorkerProfile.serviceAreaIds
                .map((id) => getAreaById(id)?.name)
                .filter(Boolean)
                .join(', ')}
              )
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={currentWorkerProfile.busy||currentWorkerProfile.reserved}
              onClick={() => void toggleWorkerAvailability(!currentWorkerProfile.available)}
              aria-pressed={currentWorkerProfile.available}
              className={`min-h-12 rounded-full px-6 text-sm font-bold transition-colors ${
                currentWorkerProfile.available
                  ? 'bg-[#DBF86D] text-[#161822] hover:bg-[#FFFFFF]'
                  : 'border border-[#FFFFFF]/35 text-[#FFFFFF]'
              }`}
            >
              {currentWorkerProfile.reserved?t('booking.statuses.Confirmed'):currentWorkerProfile.busy?t('pro.working'):currentWorkerProfile.available
                ? t('worker.statusAvailable')
                : t('worker.statusUnavailable')}
            </button>
            <Link
              to="/worker/onboarding"
              className="inline-flex min-h-12 items-center rounded-full border border-[#FFFFFF]/35 px-5 text-xs font-bold text-[#FFFFFF] hover:border-[#DBF86D]"
            >
              {t('worker.editProfile')}
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav
              aria-label="Worker dashboard navigation"
              className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {(
                [
                  ['overview', t('worker.tabs.overview')],
                  ['requests', t('worker.tabs.requests', { count: incomingRequests.length })],
                  ['quotations', t('worker.tabs.quotations', { count: myQuotations.length })],
                  ['jobs', t('worker.tabs.jobs', { count: activeJobs.length + completedJobs.length })],
                  ['calendar', t('worker.tabs.calendar')],
                  ['messages', t('worker.tabs.messages', { count: myConversations.length })],
                  ['reviews', t('worker.tabs.reviews', { count: myReviews.length })],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`min-h-11 shrink-0 rounded-full px-5 py-2.5 text-start text-xs font-bold tracking-wide uppercase transition-colors ${
                    tab === key
                      ? 'bg-[#3044EE] text-[#FFFFFF]'
                      : 'border border-[#DCDDD5] bg-[#FFFFFF] text-[#161822] hover:border-[#3044EE]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </aside>

          <section className="lg:col-span-9">
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rr-card p-6">
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('worker.incomingRequests')}
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold">
                      {incomingRequests.length}
                    </p>
                  </div>
                  <div className="rr-card p-6">
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('worker.activeJobs')}
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold">{activeJobs.length}</p>
                  </div>
                  <div className="rr-card p-6">
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('worker.completedTotals')}
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold">
                      {formatPkr(recordedCompletedTotalPkr)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#757781]">{t('worker.offlineNote')}</p>
                  </div>
                </div>

                {incomingRequests.length > 0 ? (
                  <div className="rounded-[24px] bg-[#DBF86D] p-6 text-[#161822] sm:p-8">
                    <span className="inline-flex rounded-full bg-[#161822] px-3 py-1 text-[11px] font-bold text-[#DBF86D] uppercase">
                      {t('worker.needsResponse')}
                    </span>
                    <p className="mt-3 font-display text-2xl font-bold">
                      {incomingRequests[0].title} — {incomingRequests[0].customerName}
                    </p>
                    <Link
                      to={`/bookings/${
                        myBookings.find((b) => b.requestId === incomingRequests[0].id)?.id ?? ''
                      }`}
                      className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#3044EE] px-6 text-xs font-bold text-[#FFFFFF] hover:bg-[#161822]"
                    >
                      {t('worker.reviewAndQuote')}
                    </Link>
                  </div>
                ) : (
                  <div className="rr-card p-6">
                    <p className="font-display text-lg font-bold">{t('worker.noPendingRequests')}</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'requests' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h2 className="font-display text-xl font-bold">
                    {t('worker.incomingRequests')} ({incomingRequests.length})
                  </h2>
                  {incomingRequests.length === 0 ? (
                    <p className="rr-card p-6 text-sm text-[#757781]">
                      {t('worker.noPendingRequests')}
                    </p>
                  ) : (
                    incomingRequests.map((req) => {
                      const linkedBooking = myBookings.find((b) => b.requestId === req.id)
                      return (
                        <div
                          key={req.id}
                          className="rr-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                        >
                          <div>
                            <span className="rounded-full bg-[#3044EE] px-3 py-0.5 text-[11px] font-bold text-[#FFFFFF] uppercase">
                              {t(`booking.statuses.${req.status}`, { defaultValue: req.status })}
                            </span>
                            <h3 className="mt-2 font-display text-xl font-bold">{req.title}</h3>
                            <p className="mt-1 text-sm text-[#757781]">
                              {req.customerName} · {getAreaById(req.areaId)?.name} ·{' '}
                              {req.preferredDate} ({req.preferredWindow})
                            </p>
                          </div>
                          {linkedBooking && (
                            <Link
                              to={`/bookings/${linkedBooking.id}`}
                              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#3044EE] px-5 text-xs font-bold text-[#FFFFFF]"
                            >
                              {t('worker.reviewAndQuote')}
                            </Link>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>

                {declinedOrCancelled.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold tracking-wider text-[#757781] uppercase">
                      Cancelled ({declinedOrCancelled.length})
                    </h3>
                    {declinedOrCancelled.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-4 py-3 text-sm text-[#757781]"
                      >
                        {req.title} — {req.customerName}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'quotations' && (
              <div className="space-y-3">
                {myQuotations.length === 0 ? (
                  <p className="rr-card p-6 text-sm text-[#757781]">
                    No quotations sent yet.
                  </p>
                ) : (
                  myQuotations.map((qt) => {
                    const booking = myBookings.find((b) => b.requestId === qt.requestId)
                    return (
                      <div key={qt.id} className="rr-card flex items-center justify-between p-5">
                        <div>
                          <p className="font-display text-xl font-bold">{formatPkr(qt.amountPkr)}</p>
                          <p className="text-xs text-[#757781]">
                            {booking?.title ?? 'Request'} · {qt.status}
                          </p>
                        </div>
                        {booking && (
                          <Link
                            to={`/bookings/${booking.id}`}
                            className="min-h-10 rounded-full border border-[#DCDDD5] px-4 py-2 text-xs font-bold"
                          >
                            {t('dashboard.openBooking')}
                          </Link>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {tab === 'jobs' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    {t('worker.activeJobs')} ({activeJobs.length})
                  </h2>
                  <div className="mt-3 space-y-3">
                    {activeJobs.length === 0 ? (
                      <p className="rr-card p-6 text-sm text-[#757781]">
                        {t('dashboard.noActiveBookings')}
                      </p>
                    ) : (
                      activeJobs.map((bk) => (
                        <div
                          key={bk.id}
                          className="rr-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                        >
                          <div>
                            <span className="rounded-full bg-[#DBF86D] px-3 py-0.5 text-[11px] font-bold text-[#161822] uppercase">
                              {t(`booking.statuses.${bk.status}`, { defaultValue: bk.status })}
                            </span>
                            <h3 className="mt-2 font-display text-xl font-bold">{bk.title}</h3>
                            <p className="text-sm text-[#757781]">
                              {bk.customerName} · {bk.scheduledDate} ·{' '}
                              {bk.agreedAmountPkr ? formatPkr(bk.agreedAmountPkr) : ''}
                            </p>
                          </div>
                          <Link
                            to={`/bookings/${bk.id}`}
                            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#3044EE] px-5 text-xs font-bold text-[#FFFFFF]"
                          >
                            {t('dashboard.openBooking')}
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-xl font-bold">
                    {t('dashboard.completedCount')} ({completedJobs.length})
                  </h2>
                  <div className="mt-3 space-y-3">
                    {completedJobs.length === 0 ? (
                      <p className="rr-card p-6 text-sm text-[#757781]">
                        {t('dashboard.noHistory')}
                      </p>
                    ) : (
                      completedJobs.map((bk) => (
                        <div key={bk.id} className="rr-card flex items-center justify-between p-5">
                          <div>
                            <h3 className="font-display text-lg font-bold">{bk.title}</h3>
                            <p className="text-xs text-[#757781]">
                              {bk.customerName} · {bk.scheduledDate} ·{' '}
                              {bk.agreedAmountPkr ? formatPkr(bk.agreedAmountPkr) : ''}
                            </p>
                          </div>
                          <Link
                            to={`/bookings/${bk.id}`}
                            className="text-xs font-bold text-[#3044EE] underline"
                          >
                            {t('dashboard.openBooking')}
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'calendar' && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold">{t('worker.tabs.calendar')}</h2>
                {myBookings.filter((b) => b.status !== 'Cancelled').length === 0 ? (
                  <p className="rr-card p-6 text-sm text-[#757781]">
                    {t('dashboard.noActiveBookings')}
                  </p>
                ) : (
                  [...myBookings]
                    .filter((b) => b.status !== 'Cancelled')
                    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
                    .map((bk) => (
                      <Link
                        key={bk.id}
                        to={`/bookings/${bk.id}`}
                        className="rr-card flex items-center justify-between p-5 hover:border-[#3044EE]"
                      >
                        <div className="flex items-center gap-4">
                          <Calendar className="h-5 w-5 text-[#3044EE]" />
                          <div>
                            <p className="font-display text-base font-bold">
                              {bk.scheduledDate} — {bk.scheduledWindow}
                            </p>
                            <p className="text-xs text-[#757781]">
                              {bk.title} ({bk.customerName})
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-[#3044EE] px-3 py-1 text-[10px] font-bold text-[#FFFFFF] uppercase">
                          {t(`booking.statuses.${bk.status}`, { defaultValue: bk.status })}
                        </span>
                      </Link>
                    ))
                )}
              </div>
            )}

            {tab === 'messages' && (
              <div className="space-y-3">
                {myConversations.length === 0 ? (
                  <p className="rr-card p-6 text-sm text-[#757781]">
                    {t('dashboard.noConversations')}
                  </p>
                ) : (
                  myConversations.map((conv) => {
                    const otherId = conv.participantIds.find((id) => id !== currentUser?.id) ?? ''
                    const unread = messages.filter(
                      (m) =>
                        m.conversationId === conv.id &&
                        currentUser &&
                        !m.readBy.includes(currentUser.id),
                    ).length
                    return (
                      <Link
                        key={conv.id}
                        to={`/messages/${conv.id}`}
                        className="rr-card flex items-center justify-between p-5 hover:border-[#3044EE]"
                      >
                        <div>
                          <p className="font-display text-lg font-bold">
                            {conv.participantNames[otherId] ?? t('booking.customer')}
                          </p>
                          <p className="mt-1 text-xs text-[#757781]">{conv.lastMessagePreview}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {unread > 0 && (
                            <span className="rounded-full bg-[#DBF86D] px-2.5 py-0.5 text-xs font-bold text-[#161822]">
                              {unread}
                            </span>
                          )}
                          <MessageSquare className="h-4 w-4 text-[#3044EE]" />
                        </div>
                      </Link>
                    )
                  })
                )}
              </div>
            )}

            {tab === 'reviews' && (
              <div className="space-y-3">
                {myReviews.length === 0 ? (
                  <p className="rr-card p-6 text-sm text-[#757781]">{t('dashboard.noReviews')}</p>
                ) : (
                  myReviews.map((rev) => (
                    <div key={rev.id} className="rr-card p-5">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-[#161822]">{rev.customerName}</p>
                        <span className="text-xs text-[#757781]">
                          {formatShortDate(rev.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < rev.rating ? 'fill-[#DBF86D] text-[#161822]' : 'text-[#161822]/20'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-2 text-sm text-[#161822]">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

