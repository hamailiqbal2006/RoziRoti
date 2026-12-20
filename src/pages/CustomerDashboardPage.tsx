import { ArrowRight, Calendar, MessageSquare, Settings, Star } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { getAreasForCity, PAKISTAN_CITIES } from '../data/catalog'
import { formatPkr, formatShortDate } from '../lib/formatting'

type CustomerTab = 'overview' | 'active' | 'history' | 'messages' | 'reviews' | 'settings'

export function CustomerDashboardPage() {
  const { t, i18n } = useTranslation()
  const {
    currentUser,
    bookings,
    quotations,
    conversations,
    messages,
    reviews,
    updateOwnProfile,
  } = useApp()

  const isUrdu = i18n.language === 'ur'
  const [tab, setTab] = useState<CustomerTab>('overview')
  const [nameInput, setNameInput] = useState(currentUser?.fullName ?? '')
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone ?? '')
  const [cityId, setCityId] = useState(currentUser?.cityId ?? PAKISTAN_CITIES[0].id)
  const [areaId, setAreaId] = useState(
    currentUser?.areaId ?? getAreasForCity(PAKISTAN_CITIES[0].id)[0].id,
  )
  const [savedNotice, setSavedNotice] = useState(false)

  const myBookings = useMemo(
    () => bookings.filter((b) => b.customerId === currentUser?.id),
    [bookings, currentUser?.id],
  )
  const activeBookings = useMemo(
    () => myBookings.filter((b) => !['Completed','Cancelled','Rejected'].includes(b.status)),
    [myBookings],
  )
  const historyBookings = useMemo(
    () => myBookings.filter((b) => ['Completed','Cancelled','Rejected'].includes(b.status)),
    [myBookings],
  )
  const myConversations = useMemo(
    () =>
      conversations.filter((c) =>
        currentUser ? c.participantIds.includes(currentUser.id) : false,
      ),
    [conversations, currentUser],
  )
  const myReviews = useMemo(
    () => reviews.filter((r) => r.customerId === currentUser?.id),
    [reviews, currentUser?.id],
  )
  const unreviewedCompleted = useMemo(
    () =>
      historyBookings.filter(
        (b) => b.status === 'Completed' && !reviews.some((r) => r.bookingId === b.id),
      ),
    [historyBookings, reviews],
  )

  const pendingQuotesCount = activeBookings.filter((b) =>
    quotations.some((q) => q.requestId === b.requestId && q.status === 'Pending'),
  ).length

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault()
    await updateOwnProfile({
      fullName: nameInput,
      phone: phoneInput,
      cityId,
      areaId,
    })
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2500)
  }

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-[4%] pt-24 pb-16 sm:pt-28">
        <div className="flex flex-col justify-between gap-4 rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF] sm:p-8 md:flex-row md:items-end">
          <div>
            <span className="inline-flex rounded-full bg-[#DBF86D] px-3.5 py-1 text-xs font-bold text-[#161822]">
              {t('dashboard.customerTag')}
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {currentUser?.fullName}
            </h1>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-[#DBF86D] px-6 py-2.5 text-sm font-bold text-[#161822] hover:bg-[#FFFFFF] md:self-auto"
          >
            <span>{t('home.findProfessional')}</span>
            <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav
              aria-label="Customer dashboard sections"
              className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {(
                [
                  ['overview', t('dashboard.overview')],
                  ['active', t('dashboard.activeBookings', { count: activeBookings.length })],
                  ['history', t('dashboard.history', { count: historyBookings.length })],
                  ['messages', t('dashboard.messages', { count: myConversations.length })],
                  ['reviews', t('dashboard.reviews', { count: myReviews.length })],
                  ['settings', t('dashboard.settings')],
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
                <div className="rounded-[24px] bg-[#161822] p-6 text-[#FFFFFF] sm:p-8">
                  <p className="text-xs font-bold tracking-widest text-[#DBF86D] uppercase">
                    {t('dashboard.nextAction')}
                  </p>
                  {pendingQuotesCount > 0 ? (
                    <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <p className="font-display text-xl font-bold">
                        {t('dashboard.pendingQuotesNotice', { count: pendingQuotesCount })}
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('active')}
                        className="min-h-11 rounded-full bg-[#DBF86D] px-6 text-xs font-bold text-[#161822]"
                      >
                        {t('dashboard.reviewQuotations')}
                      </button>
                    </div>
                  ) : unreviewedCompleted.length > 0 ? (
                    <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <p className="font-display text-xl font-bold">
                        {t('dashboard.leaveReviewPrompt', {
                          name: unreviewedCompleted[0].workerName,
                        })}
                      </p>
                      <Link
                        to={`/bookings/${unreviewedCompleted[0].id}`}
                        className="inline-flex min-h-11 items-center rounded-full bg-[#DBF86D] px-6 text-xs font-bold text-[#161822]"
                      >
                        {t('dashboard.writeReview')}
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <p className="font-display text-xl font-bold">
                        {t('dashboard.browsePrompt')}
                      </p>
                      <Link
                        to="/marketplace"
                        className="inline-flex min-h-11 items-center rounded-full bg-[#DBF86D] px-6 text-xs font-bold text-[#161822]"
                      >
                        {t('nav.exploreServices')}
                      </Link>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rr-card p-6">
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('dashboard.activeCount')}
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold">{activeBookings.length}</p>
                  </div>
                  <div className="rr-card p-6">
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('dashboard.pendingCount')}
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold">{pendingQuotesCount}</p>
                  </div>
                  <div className="rr-card p-6">
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('dashboard.completedCount')}
                    </p>
                    <p className="mt-2 font-display text-3xl font-bold">
                      {historyBookings.filter((b) => b.status === 'Completed').length}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {(tab === 'active' || tab === 'history') && (
              <div className="space-y-4">
                {(tab === 'active' ? activeBookings : historyBookings).length === 0 ? (
                  <div className="rr-card p-8">
                    <p className="font-display text-xl font-bold">
                      {tab === 'active'
                        ? t('dashboard.noActiveBookings')
                        : t('dashboard.noHistory')}
                    </p>
                    <Link
                      to="/marketplace"
                      className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#3044EE] px-6 text-xs font-bold text-[#FFFFFF]"
                    >
                      {t('home.findProfessional')}
                    </Link>
                  </div>
                ) : (
                  (tab === 'active' ? activeBookings : historyBookings).map((bk) => (
                    <div
                      key={bk.id}
                      className="rr-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#3044EE] px-3 py-0.5 text-[11px] font-bold text-[#FFFFFF] uppercase">
                            {t(`booking.statuses.${bk.status}`, { defaultValue: bk.status })}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-[#757781]">
                            <Calendar className="h-3.5 w-3.5" />
                            {bk.scheduledDate}
                          </span>
                        </div>
                        <h2 className="mt-2 font-display text-xl font-bold">{bk.title}</h2>
                        <p className="text-sm text-[#757781]">
                          {bk.workerName} ·{' '}
                          {bk.agreedAmountPkr ? formatPkr(bk.agreedAmountPkr) : t('booking.awaitingQuote')}
                        </p>
                      </div>
                      <Link
                        to={`/bookings/${bk.id}`}
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#3044EE] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#161822]"
                      >
                        {t('dashboard.openBooking')}
                      </Link>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'messages' && (
              <div className="space-y-3">
                {myConversations.length === 0 ? (
                  <div className="rr-card p-8">
                    <p className="text-sm text-[#757781]">{t('dashboard.noConversations')}</p>
                  </div>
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
                            {conv.participantNames[otherId] ?? t('booking.professional')}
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
              <div className="space-y-4">
                {myReviews.length === 0 ? (
                  <div className="rr-card p-8">
                    <p className="text-sm text-[#757781]">{t('dashboard.noReviews')}</p>
                  </div>
                ) : (
                  myReviews.map((rev) => (
                    <div key={rev.id} className="rr-card p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < rev.rating ? 'fill-[#DBF86D] text-[#161822]' : 'text-[#161822]/20'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-[#757781]">
                          {formatShortDate(rev.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#161822]">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'settings' && (
              <form
                onSubmit={(e) => void handleSaveSettings(e)}
                className="rr-card max-w-xl space-y-4 p-6 sm:p-8"
              >
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#3044EE]" />
                  <h2 className="font-display text-xl font-bold">{t('dashboard.settings')}</h2>
                </div>
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-bold text-[#757781] uppercase">
                    {t('auth.fullName')}
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-bold text-[#757781] uppercase">
                    {t('auth.phoneOptional')}
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cust-city" className="block text-xs font-bold text-[#757781] uppercase">
                      {t('auth.city')}
                    </label>
                    <select
                      id="cust-city"
                      value={cityId}
                      onChange={(e) => {
                        setCityId(e.target.value)
                        setAreaId(getAreasForCity(e.target.value)[0]?.id ?? '')
                      }}
                      className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {t(`cities.${c.id}`, { defaultValue: c.name })}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cust-area" className="block text-xs font-bold text-[#757781] uppercase">
                      {t('auth.neighborhood')}
                    </label>
                    <select
                      id="cust-area"
                      value={areaId}
                      onChange={(e) => setAreaId(e.target.value)}
                      className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                    >
                      {getAreasForCity(cityId).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {savedNotice && (
                  <p className="rounded-2xl bg-[#DBF86D] px-4 py-2 text-xs font-bold text-[#161822]">
                    {t('dashboard.savedNotice')}
                  </p>
                )}
                <button
                  type="submit"
                  className="min-h-11 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
                >
                  {t('dashboard.saveChanges')}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

