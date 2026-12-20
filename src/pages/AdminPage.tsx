import { ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { formatPkr, formatShortDate } from '../lib/formatting'

type AdminTab = 'workers' | 'categories' | 'reports' | 'bookings' | 'accounts'

export function AdminPage() {
  const { t } = useTranslation()
  const {
    categories,
    workerProfiles,
    allProfiles,
    reports,
    bookings,
    isDemoMode,
    adminVerifyWorker,
    adminToggleSuspend,
    adminToggleCategory,
    adminAddCategory,
    adminResolveReport,
    resetDemoData,
  } = useApp()

  const [tab, setTab] = useState<AdminTab>('workers')
  const [catName, setCatName] = useState('')
  const [catHeadline, setCatHeadline] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [catError, setCatError] = useState<string | null>(null)

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault()
    setCatError(null)
    try {
      await adminAddCategory(catName, catHeadline, catDesc)
      setCatName('')
      setCatHeadline('')
      setCatDesc('')
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Unable to add category.')
    }
  }

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-[4%] pt-24 pb-16 sm:pt-28">
        <div className="flex flex-col justify-between gap-4 rounded-[24px] bg-[#161822] p-6 text-[#FFFFFF] sm:p-8 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#DBF86D] px-3.5 py-1 text-xs font-bold tracking-wider text-[#161822] uppercase">
              <ShieldCheck className="h-4 w-4" />
              <span>{t('admin.badge')}</span>
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {t('admin.title')}
            </h1>
          </div>
          {isDemoMode && (
            <button
              type="button"
              onClick={resetDemoData}
              className="min-h-11 rounded-full bg-[#DBF86D] px-5 text-xs font-bold text-[#161822] hover:bg-[#FFFFFF]"
            >
              {t('admin.resetDemo')}
            </button>
          )}
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {(
            [
              ['workers', t('admin.tabs.workers', { count: workerProfiles.length })],
              [
                'reports',
                t('admin.tabs.reports', {
                  count: reports.filter((r) => r.status === 'Open').length,
                }),
              ],
              ['categories', t('admin.tabs.categories', { count: categories.length })],
              ['bookings', t('admin.tabs.bookings', { count: bookings.length })],
              ['accounts', t('admin.tabs.accounts', { count: allProfiles.length })],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-11 shrink-0 rounded-full px-5 text-xs font-bold uppercase ${
                tab === key
                  ? 'bg-[#3044EE] text-[#FFFFFF]'
                  : 'border border-[#DCDDD5] bg-[#FFFFFF] text-[#161822]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <section className="mt-6">
          {tab === 'workers' && (
            <div className="space-y-3">
              {workerProfiles.map((wp) => (
                <div
                  key={wp.userId}
                  className="rr-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-display text-lg font-bold">
                      {wp.fullName}{' '}
                      <span className="text-xs font-normal text-[#757781]">({wp.profession})</span>
                    </p>
                    <p className="mt-1 text-xs text-[#757781]">
                      <strong className="uppercase text-[#161822]">{wp.verificationStatus}</strong> ·{' '}
                      {t('pro.yearsExp', { count: wp.yearsExperience })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void adminVerifyWorker(wp.userId, 'verified')}
                      className={`min-h-10 rounded-full px-4 text-xs font-bold ${
                        wp.verificationStatus === 'verified'
                          ? 'bg-[#3044EE] text-[#FFFFFF]'
                          : 'bg-[#DBF86D] text-[#161822]'
                      }`}
                    >
                      {t('admin.approveVerified')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void adminVerifyWorker(wp.userId, 'pending')}
                      className="min-h-10 rounded-full border border-[#DCDDD5] px-4 text-xs font-bold"
                    >
                      {t('admin.markPending')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void adminVerifyWorker(wp.userId, 'unverified')}
                      className="min-h-10 rounded-full border border-[#DCDDD5] px-4 text-xs font-bold"
                    >
                      {t('admin.revoke')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void handleAddCategory(e)}
                className="rr-card grid grid-cols-1 gap-3 p-6 sm:grid-cols-4"
              >
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category name"
                  className="min-h-11 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                />
                <input
                  type="text"
                  value={catHeadline}
                  onChange={(e) => setCatHeadline(e.target.value)}
                  placeholder="Headline"
                  className="min-h-11 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                />
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Description"
                  className="min-h-11 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-11 rounded-full bg-[#3044EE] px-4 text-xs font-bold text-[#FFFFFF]"
                >
                  {t('admin.addCategory')}
                </button>
                {catError && (
                  <p className="text-xs font-semibold text-[#C83232] sm:col-span-4">{catError}</p>
                )}
              </form>

              <div className="space-y-2">
                {categories.map((cat) => (
                  <div key={cat.id} className="rr-card flex items-center justify-between p-4">
                    <div>
                      <p className="font-display text-base font-bold">
                        {cat.name}{' '}
                        <span className="text-xs font-normal text-[#757781]">({cat.slug})</span>
                      </p>
                      <p className="text-xs text-[#757781]">{cat.headline}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void adminToggleCategory(cat.id, !cat.active)}
                      className={`min-h-10 rounded-full px-4 text-xs font-bold ${
                        cat.active
                          ? 'bg-[#3044EE] text-[#FFFFFF]'
                          : 'border border-[#DCDDD5] text-[#757781]'
                      }`}
                    >
                      {cat.active ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="rr-card p-6 text-sm text-[#757781]">
                  No user or content reports submitted.
                </p>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rr-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs font-bold uppercase text-[#C83232]">{rep.status}</p>
                      <p className="mt-1 font-display text-base font-bold">
                        {rep.targetUserName} — {rep.reason}
                      </p>
                      <p className="text-xs text-[#757781]">
                        {rep.reporterName} · {formatShortDate(rep.createdAt)} · {rep.details}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void adminResolveReport(rep.id, 'Reviewed')}
                        className="min-h-10 rounded-full border border-[#DCDDD5] px-4 text-xs font-bold"
                      >
                        Reviewed
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminResolveReport(rep.id, 'Resolved')}
                        className="min-h-10 rounded-full bg-[#3044EE] px-4 text-xs font-bold text-[#FFFFFF]"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="space-y-3">
              {bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="rr-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="rounded-full bg-[#3044EE] px-3 py-0.5 text-[10px] font-bold text-[#FFFFFF] uppercase">
                      {t(`booking.statuses.${bk.status}`, { defaultValue: bk.status })}
                    </span>
                    <p className="mt-1.5 font-display text-base font-bold">{bk.title}</p>
                    <p className="text-xs text-[#757781]">
                      {bk.customerName} · {bk.workerName} ·{' '}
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
              ))}
            </div>
          )}

          {tab === 'accounts' && (
            <div className="space-y-3">
              {allProfiles.map((prof) => (
                <div key={prof.id} className="rr-card flex items-center justify-between p-4">
                  <div>
                    <p className="font-display text-base font-bold">
                      {prof.fullName}{' '}
                      <span className="text-xs font-normal text-[#757781]">({prof.role})</span>
                    </p>
                    <p className="text-xs text-[#757781]">{prof.email}</p>{prof.deletionRequestedAt?<p className="mt-1 font-bold text-sm text-red-700">{t("account.deletionPending")} · {formatShortDate(prof.deletionRequestedAt)}</p>:prof.deactivatedAt?<p className="mt-1 text-sm font-bold">{t("account.deactivated")}</p>:null}
                  </div>
                  {prof.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => void adminToggleSuspend(prof.id, !prof.suspended)}
                      className={`min-h-10 rounded-full px-4 text-xs font-bold ${
                        prof.suspended
                          ? 'bg-[#C83232] text-[#FFFFFF]'
                          : 'border border-[#DCDDD5] text-[#161822]'
                      }`}
                    >
                      {prof.suspended ? t('admin.restore') : t('admin.suspend')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

