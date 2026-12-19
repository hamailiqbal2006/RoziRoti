import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  MessageSquare,
  Star,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { getAreaById, getCityById } from '../data/catalog'
import { formatDateTime, formatPkr } from '../lib/formatting'

export function BookingDetailPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    currentUser,
    bookings,
    requests,
    quotations,
    reviews,
    submitQuotation,
    declineRequest,
    acceptQuotation,
    declineQuotation,
    transitionBookingStatus,
    ensureConversationWithWorker,
    submitReview,
  } = useApp()

  const isUrdu = i18n.language === 'ur'
  const booking = bookings.find((b) => b.id === id)
  const request = booking ? requests.find((r) => r.id === booking.requestId) : undefined
  const bookingQuotations = booking
    ? quotations.filter((q) => q.requestId === booking.requestId)
    : []
  const existingReview = booking ? reviews.find((r) => r.bookingId === booking.id) : undefined

  const [quoteAmount, setQuoteAmount] = useState('1500')
  const [quoteDuration, setQuoteDuration] = useState('1–2 hours')
  const [quoteNote, setQuoteNote] = useState('')
  const [rating, setRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!booking || !currentUser) {
    return (
      <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-[4%] pt-28 pb-20">
          <div className="rr-card p-8">
            <h1 className="font-display text-3xl font-bold">Booking not found</h1>
            <Link
              to="/"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF]"
            >
              {t('booking.backDashboard')}
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const isAuthorized =
    currentUser.id === booking.customerId ||
    currentUser.id === booking.workerId ||
    currentUser.role === 'admin'

  if (!isAuthorized) {
    return (
      <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-[4%] pt-28 pb-20">
          <div className="rr-card p-8">
            <h1 className="font-display text-3xl font-bold">Access denied</h1>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const isCustomer = currentUser.id === booking.customerId
  const isWorker = currentUser.id === booking.workerId
  const city = getCityById(booking.cityId)
  const area = getAreaById(booking.areaId)

  const runAction = async (fn: () => Promise<unknown>) => {
    setActionError(null)
    setBusy(true)
    try {
      await fn()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  const handleSendQuote = (e: FormEvent) => {
    e.preventDefault()
    const amt = Number(quoteAmount)
    if (!Number.isFinite(amt) || amt < 100) {
      setActionError('Enter a valid quotation amount of at least PKR 100.')
      return
    }
    void runAction(() =>
      submitQuotation({
        requestId: booking.requestId,
        amountPkr: amt,
        estimatedDuration: quoteDuration,
        note: quoteNote,
      }),
    )
  }

  const handleOpenChat = async () => {
    const otherId = isCustomer ? booking.workerId : booking.customerId
    const conv = await ensureConversationWithWorker(otherId, booking.id, booking.requestId)
    navigate(`/messages/${conv.id}`)
  }

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault()
    if (reviewComment.trim().length < 4) {
      setActionError('Please write at least 4 characters in your review.')
      return
    }
    void runAction(() => submitReview(booking.id, rating, reviewComment))
  }

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-[4%] pt-24 pb-16 sm:pt-28">
        <Link
          to={isWorker ? '/worker/dashboard' : '/dashboard'}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold text-[#161822]"
        >
          <ArrowLeft className={`h-3.5 w-3.5 ${isUrdu ? 'rotate-180' : ''}`} />
          <span>{t('booking.backDashboard')}</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <section className="rr-card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCDDD5] pb-5">
                <div>
                  <span className="inline-block rounded-full bg-[#3044EE] px-3.5 py-1 text-xs font-bold text-[#FFFFFF] uppercase">
                    {t(`booking.statuses.${booking.status}`, { defaultValue: booking.status })}
                  </span>
                  <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-4xl">
                    {booking.title}
                  </h1>
                  <p className="mt-1 text-sm text-[#757781]">
                    {t('booking.customer')}: <strong className="text-[#161822]">{booking.customerName}</strong> ·{' '}
                    {t('booking.professional')}: <strong className="text-[#161822]">{booking.workerName}</strong>
                  </p>
                </div>

                <div className="text-start sm:text-end">
                  <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
                    {t('booking.agreedAmount')}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#161822]">
                    {booking.agreedAmountPkr ? formatPkr(booking.agreedAmountPkr) : t('booking.awaitingQuote')}
                  </p>
                  <p className="text-[11px] text-[#757781]">{t('booking.settledOffline')}</p>
                </div>
              </div>

              {request && (
                <div className="mt-5 space-y-4">
                  <p className="text-sm leading-relaxed text-[#161822]">{request.description}</p>
                  {request.attachmentUrls.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {request.attachmentUrls.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt={`Job photo ${idx + 1}`}
                          className="h-24 w-24 rounded-2xl border border-[#DCDDD5] object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-5 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 text-sm">
                  <Calendar className="mt-0.5 h-4 w-4 text-[#3044EE]" />
                  <div>
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('booking.schedule')}
                    </p>
                    <p className="font-semibold">
                      {booking.scheduledDate} · {booking.scheduledWindow}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-sm">
                  <Lock className="mt-0.5 h-4 w-4 text-[#3044EE]" />
                  <div>
                    <p className="text-xs font-bold text-[#757781] uppercase">
                      {t('booking.privateLocation')}
                    </p>
                    <p className="font-semibold">
                      {booking.privateAddress}, {area?.name ?? ''}, {city?.name ?? ''}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Quotations & Actions */}
            <section className="rr-card p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold">{t('booking.quotationsHeading')}</h2>

              {actionError && (
                <p role="alert" className="mt-3 rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
                  {actionError}
                </p>
              )}

              {bookingQuotations.length > 0 && (
                <div className="mt-4 space-y-3">
                  {bookingQuotations.map((qt) => (
                    <div
                      key={qt.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-2xl font-bold text-[#161822]">
                            {formatPkr(qt.amountPkr)}
                          </span>
                          <span className="rounded-full bg-[#DBF86D] px-3 py-0.5 text-[10px] font-bold text-[#161822] uppercase">
                            {qt.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#757781]">
                          {t('booking.estDuration', { duration: qt.estimatedDuration })}
                        </p>
                        {qt.note && <p className="mt-2 text-sm text-[#161822]">{qt.note}</p>}
                      </div>

                      {isCustomer && qt.status === 'Pending' && booking.status === 'Quoted' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void runAction(() => acceptQuotation(qt.id))}
                            className="min-h-11 rounded-full bg-[#3044EE] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#161822]"
                          >
                            {t('booking.acceptQuote')}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void runAction(() => declineQuotation(qt.id))}
                            className="min-h-11 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#161822]"
                          >
                            {t('booking.decline')}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isWorker && (booking.status === 'Requested' || booking.status === 'Quoted') && (
                <form onSubmit={handleSendQuote} className="mt-6 space-y-4 border-t border-[#DCDDD5] pt-5">
                  <h3 className="text-xs font-bold tracking-wider text-[#3044EE] uppercase">
                    {t('booking.sendQuote')}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="quote-pkr" className="block text-xs font-bold text-[#757781] uppercase">
                        {t('booking.amountPkr')}
                      </label>
                      <input
                        id="quote-pkr"
                        type="number"
                        min={100}
                        required
                        value={quoteAmount}
                        onChange={(e) => setQuoteAmount(e.target.value)}
                        className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="quote-dur" className="block text-xs font-bold text-[#757781] uppercase">
                        {t('booking.durationLabel')}
                      </label>
                      <input
                        id="quote-dur"
                        type="text"
                        required
                        value={quoteDuration}
                        onChange={(e) => setQuoteDuration(e.target.value)}
                        className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="quote-note" className="block text-xs font-bold text-[#757781] uppercase">
                      {t('booking.scopeNote')}
                    </label>
                    <input
                      id="quote-note"
                      type="text"
                      value={quoteNote}
                      onChange={(e) => setQuoteNote(e.target.value)}
                      placeholder={t('booking.scopePlaceholder')}
                      className="mt-1 min-h-11 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-11 rounded-full bg-[#3044EE] px-6 py-2.5 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
                    >
                      {t('booking.sendQuote')}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(() => declineRequest(booking.requestId))}
                      className="min-h-11 rounded-full border border-[#DCDDD5] px-5 py-2.5 text-xs font-bold text-[#161822]"
                    >
                      {t('booking.declineRequest')}
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {isWorker && booking.status === 'Confirmed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(() =>
                        transitionBookingStatus(booking.id, 'In progress', 'Work started on site.'),
                      )
                    }
                    className="min-h-11 rounded-full bg-[#3044EE] px-6 py-2.5 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
                  >
                    {t('booking.markInProgress')}
                  </button>
                )}
                {(isWorker || isCustomer) && booking.status === 'In progress' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(() =>
                        transitionBookingStatus(
                          booking.id,
                          'Completed',
                          'Service completed; payment handled offline.',
                        ),
                      )
                    }
                    className="min-h-11 rounded-full bg-[#DBF86D] px-6 py-2.5 text-sm font-bold text-[#161822] hover:bg-[#161822] hover:text-[#FFFFFF]"
                  >
                    {t('booking.markCompleted')}
                  </button>
                )}
                {booking.status !== 'Completed' && booking.status !== 'Cancelled' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(() =>
                        transitionBookingStatus(booking.id, 'Cancelled', 'Cancelled by participant.'),
                      )
                    }
                    className="min-h-11 rounded-full border border-[#DCDDD5] px-5 py-2.5 text-xs font-bold text-[#757781] hover:border-[#161822] hover:text-[#161822]"
                  >
                    {t('booking.cancelBooking')}
                  </button>
                )}
              </div>
            </section>

            {/* Review */}
            {booking.status === 'Completed' && isCustomer && (
              <section className="rr-card p-6 sm:p-8">
                <h2 className="font-display text-xl font-bold">{t('booking.reviewHeading')}</h2>
                {existingReview ? (
                  <div className="mt-4 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-5">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx < existingReview.rating
                              ? 'fill-[#DBF86D] text-[#161822]'
                              : 'text-[#161822]/20'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-[#161822]">{existingReview.comment}</p>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#3044EE]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{t('booking.reviewRecorded')}</span>
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                    <div>
                      <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
                        {t('booking.rating')}
                      </p>
                      <div className="mt-2 flex gap-2">
                        {[1, 2, 3, 4, 5].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setRating(num)}
                            className={`min-h-10 min-w-10 rounded-full border text-sm font-bold ${
                              rating === num
                                ? 'border-[#3044EE] bg-[#DBF86D] text-[#161822]'
                                : 'border-[#DCDDD5] bg-[#F6F6F1] text-[#161822]'
                            }`}
                          >
                            {num}★
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="review-comment" className="block text-xs font-bold text-[#757781] uppercase">
                        {t('booking.feedback')}
                      </label>
                      <textarea
                        id="review-comment"
                        rows={3}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder={t('booking.feedbackPlaceholder')}
                        className="mt-1.5 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-3.5 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-11 rounded-full bg-[#3044EE] px-6 py-2.5 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
                    >
                      {t('booking.submitReview')}
                    </button>
                  </form>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF]">
              <h2 className="font-display text-lg font-bold">{t('booking.discussionHeading')}</h2>
              <p className="mt-1.5 text-xs text-[#FFFFFF]/80">{t('booking.discussionBody')}</p>
              <button
                type="button"
                onClick={() => void handleOpenChat()}
                className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#DBF86D] px-4 text-sm font-bold text-[#161822] hover:bg-[#FFFFFF]"
              >
                <MessageSquare className="h-4 w-4" />
                <span>{t('booking.openChat')}</span>
              </button>
            </div>

            <div className="rr-card p-6">
              <h2 className="font-display text-lg font-bold">{t('booking.timelineHeading')}</h2>
              <ol className="mt-4 space-y-4">
                {booking.events.map((ev) => (
                  <li key={ev.id} className="border-s-2 border-[#3044EE] ps-3.5">
                    <p className="text-xs font-bold uppercase text-[#161822]">
                      {t(`booking.statuses.${ev.status}`, { defaultValue: ev.status })}
                    </p>
                    <p className="mt-0.5 text-xs text-[#757781]">{ev.note}</p>
                    <p className="mt-1 text-[11px] text-[#757781]/80">
                      {formatDateTime(ev.occurredAt)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
