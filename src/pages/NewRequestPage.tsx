import { ArrowLeft, ImagePlus, Lock } from 'lucide-react'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { getAreasForCity, getCityById, PAKISTAN_CITIES } from '../data/catalog'

const TIME_WINDOWS = [
  'Morning (9 AM – 12 PM)',
  'Afternoon (12 PM – 4 PM)',
  'Evening (4 PM – 8 PM)',
  'Urgent — earliest today',
]

export function NewRequestPage() {
  const { t, i18n } = useTranslation()
  const {
    currentUser,
    workerProfiles,
    categories,
    location,
    createServiceRequest,
  } = useApp()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const isUrdu = i18n.language === 'ur'

  const preselectedWorkerId = searchParams.get('worker') ?? ''
  const [workerId, setWorkerId] = useState(
    preselectedWorkerId || workerProfiles[0]?.userId || '',
  )
  const selectedWorker = workerProfiles.find((w) => w.userId === workerId)

  const [categorySlug, setCategorySlug] = useState(
    selectedWorker?.categorySlugs[0] ?? categories[0]?.slug ?? 'electrical',
  )
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [cityId, setCityId] = useState(
    selectedWorker?.cityId ?? currentUser?.cityId ?? location.cityId,
  )
  const [areaId, setAreaId] = useState(
    selectedWorker?.serviceAreaIds[0] ??
      currentUser?.areaId ??
      getAreasForCity(cityId)[0]?.id ??
      '',
  )
  const [privateAddress, setPrivateAddress] = useState('')
  const [preferredDate, setPreferredDate] = useState(() =>
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
  )
  const [preferredWindow, setPreferredWindow] = useState(TIME_WINDOWS[0])
  const [attachments, setAttachments] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const cityAreas = getAreasForCity(cityId)

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    Array.from(files)
      .slice(0, 3 - attachments.length)
      .forEach((file) => {
        if (!validTypes.includes(file.type)) {
          setError('Only JPG, PNG, or WebP images are supported.')
          return
        }
        if (file.size > 1_500_000) {
          setError('Each photo must be under 1.5 MB.')
          return
        }
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setAttachments((prev) => [...prev, reader.result as string].slice(0, 3))
          }
        }
        reader.readAsDataURL(file)
      })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (title.trim().length < 4) {
      setError('Please enter a brief job title (at least 4 characters).')
      return
    }
    if (description.trim().length < 10) {
      setError('Describe the issue or task in at least 10 characters.')
      return
    }
    if (privateAddress.trim().length < 5) {
      setError('Please enter the street or house location for the service visit.')
      return
    }
    setSubmitting(true)
    try {
      const { booking } = await createServiceRequest({
        workerId,
        categorySlug,
        title,
        description,
        cityId,
        areaId,
        privateAddress,
        preferredDate,
        preferredWindow,
        attachmentUrls: attachments,
      })
      navigate(`/bookings/${booking.id}`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send service request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-[4%] pt-24 pb-16 sm:pt-28">
        <Link
          to={selectedWorker ? `/pros/${selectedWorker.userId}` : '/marketplace'}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold text-[#161822]"
        >
          <ArrowLeft className={`h-3.5 w-3.5 ${isUrdu ? 'rotate-180' : ''}`} />
          <span>{t('pro.backToDirectory')}</span>
        </Link>

        <div className="mt-6 rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF] sm:p-8">
          <span className="inline-flex rounded-full bg-[#DBF86D] px-3 py-1 text-xs font-bold text-[#161822]">
            {t('request.eyebrow')}
          </span>
          <h1 className="rr-display-section mt-3 text-[#FFFFFF]">{t('request.title')}</h1>
          <p className="mt-2 text-sm text-[#FFFFFF]/85">{t('request.subtitle')}</p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="rr-card mt-6 space-y-6 p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="req-worker"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('request.professional')}
              </label>
              <select
                id="req-worker"
                value={workerId}
                onChange={(e) => {
                  const nextId = e.target.value
                  setWorkerId(nextId)
                  const wp = workerProfiles.find((w) => w.userId === nextId)
                  if (wp) {
                    setCategorySlug(wp.categorySlugs[0] ?? categorySlug)
                    setCityId(wp.cityId)
                    setAreaId(wp.serviceAreaIds[0] ?? '')
                  }
                }}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm font-medium"
              >
                {workerProfiles.map((wp) => (
                  <option key={wp.userId} value={wp.userId}>
                    {wp.fullName} — {wp.profession} ({getCityById(wp.cityId)?.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="req-category"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('request.category')}
              </label>
              <select
                id="req-category"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm font-medium"
              >
                {categories
                  .filter((c) => c.active)
                  .map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {t(`categories.${cat.slug}`, { defaultValue: cat.name })}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="req-title"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('request.jobTitle')}
            </label>
            <input
              id="req-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('request.jobTitlePlaceholder')}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="req-desc"
              className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              {t('request.description')}
            </label>
            <textarea
              id="req-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('request.descriptionPlaceholder')}
              className="mt-1.5 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-4 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="req-date"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('request.preferredDate')}
              </label>
              <input
                id="req-date"
                type="date"
                required
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="req-window"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('request.preferredWindow')}
              </label>
              <select
                id="req-window"
                value={preferredWindow}
                onChange={(e) => setPreferredWindow(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
              >
                {TIME_WINDOWS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="req-city"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('auth.city')}
              </label>
              <select
                id="req-city"
                value={cityId}
                onChange={(e) => {
                  const next = e.target.value
                  setCityId(next)
                  setAreaId(getAreasForCity(next)[0]?.id ?? '')
                }}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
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
                htmlFor="req-area"
                className="block text-xs font-bold tracking-wider text-[#757781] uppercase"
              >
                {t('auth.neighborhood')}
              </label>
              <select
                id="req-area"
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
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
              htmlFor="req-address"
              className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#757781] uppercase"
            >
              <Lock className="h-3.5 w-3.5 text-[#3044EE]" />
              <span>{t('request.privateAddress')}</span>
            </label>
            <input
              id="req-address"
              type="text"
              required
              value={privateAddress}
              onChange={(e) => setPrivateAddress(e.target.value)}
              placeholder={t('request.privateAddressPlaceholder')}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold tracking-wider text-[#757781] uppercase">
              {t('request.photosLabel')}
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {attachments.length < 3 && (
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#DCDDD5] bg-[#F6F6F1] px-4 py-2 text-xs font-bold hover:border-[#3044EE]">
                  <ImagePlus className="h-4 w-4 text-[#3044EE]" />
                  <span>{t('request.attachPhoto')}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              )}
              {attachments.map((src, i) => (
                <div key={i} className="relative h-16 w-16 overflow-hidden rounded-2xl border border-[#DCDDD5]">
                  <img src={src} alt={`Attachment ${i + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                    aria-label="Remove photo"
                    className="absolute top-1 end-1 h-5 w-5 rounded-full bg-[#161822] text-[10px] font-bold text-[#FFFFFF]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-3 text-xs font-semibold text-[#C83232]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-13 w-full items-center justify-center rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822] disabled:opacity-60"
          >
            {submitting ? t('request.submitting') : t('request.submit')}
          </button>
        </form>
      </main>

      <SiteFooter />
    </div>
  )
}
