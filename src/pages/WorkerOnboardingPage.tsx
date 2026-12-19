import { ArrowLeft, ArrowRight, Check, ImagePlus } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { getAreasForCity, PAKISTAN_CITIES } from '../data/catalog'
import { createEntityId } from '../services/demoStore'
import type { PortfolioItem } from '../types/domain'

export function WorkerOnboardingPage() {
  const { t, i18n } = useTranslation()
  const {
    currentUser,
    currentWorkerProfile,
    categories,
    updateOwnProfile,
    upsertWorkerProfile,
  } = useApp()
  const navigate = useNavigate()
  const isUrdu = i18n.language === 'ur'

  const [step, setStep] = useState(1)
  const [fullName, setFullName] = useState(
    currentWorkerProfile?.fullName ?? currentUser?.fullName ?? '',
  )
  const [phone, setPhone] = useState(currentUser?.phone ?? '')
  const [avatarUrl, setAvatarUrl] = useState(currentWorkerProfile?.avatarUrl ?? '')
  const [profession, setProfession] = useState(currentWorkerProfile?.profession ?? '')
  const [categorySlugs, setCategorySlugs] = useState<string[]>(
    currentWorkerProfile?.categorySlugs ?? ['electrical'],
  )
  const [skillsText, setSkillsText] = useState(
    currentWorkerProfile?.skills.join(', ') ?? '',
  )
  const [yearsExperience, setYearsExperience] = useState(
    String(currentWorkerProfile?.yearsExperience ?? 3),
  )
  const [cityId, setCityId] = useState(
    currentWorkerProfile?.cityId ?? currentUser?.cityId ?? PAKISTAN_CITIES[0].id,
  )
  const [serviceAreaIds, setServiceAreaIds] = useState<string[]>(
    currentWorkerProfile?.serviceAreaIds ??
      (currentUser?.areaId ? [currentUser.areaId] : ['area-khi-dha']),
  )
  const [available, setAvailable] = useState(currentWorkerProfile?.available ?? true)
  const [startingPricePkr, setStartingPricePkr] = useState(
    currentWorkerProfile?.startingPricePkr
      ? String(currentWorkerProfile.startingPricePkr)
      : '800',
  )
  const [pricingNote, setPricingNote] = useState(
    currentWorkerProfile?.pricingNote ??
      'Inspection visit quoted upfront; final price confirmed before work starts.',
  )
  const [bio, setBio] = useState(currentWorkerProfile?.bio ?? '')
  const [portfolioTitle, setPortfolioTitle] = useState('')
  const [portfolioSummary, setPortfolioSummary] = useState('')
  const [portfolioImage, setPortfolioImage] = useState('')
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(
    currentWorkerProfile?.portfolio ?? [],
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const cityAreas = getAreasForCity(cityId)

  const handleImagePick = (
    e: ChangeEvent<HTMLInputElement>,
    onLoad: (dataUrl: string) => void,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Use JPG, PNG, or WebP images only.')
      return
    }
    if (file.size > 1_500_000) {
      setError('Image must be under 1.5 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoad(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const toggleCategory = (slug: string) => {
    setCategorySlugs((prev) =>
      prev.includes(slug)
        ? prev.length > 1
          ? prev.filter((s) => s !== slug)
          : prev
        : [...prev, slug],
    )
  }

  const toggleArea = (areaId: string) => {
    setServiceAreaIds((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId],
    )
  }

  const addPortfolioEntry = () => {
    if (!portfolioTitle.trim()) return
    setPortfolio((prev) => [
      ...prev,
      {
        id: createEntityId('port'),
        title: portfolioTitle.trim(),
        summary: portfolioSummary.trim() || 'Completed neighborhood project.',
        imageUrl: portfolioImage || undefined,
      },
    ])
    setPortfolioTitle('')
    setPortfolioSummary('')
    setPortfolioImage('')
  }

  const handleNext = () => {
    setError(null)
    if (step === 1 && (fullName.trim().length < 2 || profession.trim().length < 2)) {
      setError('Enter your full name and trade profession title.')
      return
    }
    if (step === 3 && serviceAreaIds.length === 0) {
      setError('Select at least one neighborhood you cover.')
      return
    }
    setStep((s) => Math.min(4, s + 1))
  }

  const handleSaveProfile = async () => {
    setError(null)
    if (bio.trim().length < 10) {
      setError('Please write a short professional description (at least 10 characters).')
      return
    }
    setSaving(true)
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      await updateOwnProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        cityId,
        areaId: serviceAreaIds[0],
        avatarUrl: avatarUrl || undefined,
      })
      await upsertWorkerProfile({
        fullName: fullName.trim(),
        avatarUrl: avatarUrl || undefined,
        profession: profession.trim(),
        categorySlugs,
        skills: skills.length > 0 ? skills : [profession.trim()],
        yearsExperience: Math.max(0, Number(yearsExperience) || 0),
        cityId,
        serviceAreaIds,
        available,
        startingPricePkr: Number(startingPricePkr) > 0 ? Number(startingPricePkr) : null,
        pricingNote: pricingNote.trim(),
        bio: bio.trim(),
        portfolio,
      })
      navigate('/worker/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save worker profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-[4%] pt-24 pb-16 sm:pt-28">
        <div className="rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF] sm:p-8">
          <span className="inline-flex rounded-full bg-[#DBF86D] px-3.5 py-1 text-xs font-bold text-[#161822]">
            {t('worker.onboardingTag', { step })}
          </span>
          <h1 className="rr-display-section mt-3 text-[#FFFFFF]">
            {t('worker.onboardingTitle')}
          </h1>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={`h-2 rounded-full transition-colors ${
                  num <= step ? 'bg-[#DBF86D]' : 'bg-[#FFFFFF]/25'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rr-card mt-6 p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold">Identity &amp; Photo</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wo-name" className="block text-xs font-bold text-[#757781] uppercase">
                    {t('auth.fullName')}
                  </label>
                  <input
                    id="wo-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="wo-phone" className="block text-xs font-bold text-[#757781] uppercase">
                    {t('auth.phoneOptional')}
                  </label>
                  <input
                    id="wo-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wo-profession" className="block text-xs font-bold text-[#757781] uppercase">
                  Trade / Profession title
                </label>
                <input
                  id="wo-profession"
                  type="text"
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  placeholder="e.g., Master Electrician & UPS Specialist"
                  className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                />
              </div>

              <div>
                <p className="text-xs font-bold text-[#757781] uppercase">
                  Profile photograph (optional)
                </p>
                <div className="mt-2 flex items-center gap-4">
                  {avatarUrl && (
                    <img src={avatarUrl} alt="Profile preview" className="h-16 w-16 rounded-2xl object-cover" />
                  )}
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#DCDDD5] px-4 text-xs font-bold hover:border-[#3044EE]">
                    <ImagePlus className="h-4 w-4 text-[#3044EE]" />
                    <span>Upload portrait</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleImagePick(e, setAvatarUrl)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold">Categories &amp; Skills</h2>
              <div>
                <p className="text-xs font-bold text-[#757781] uppercase">
                  Select service categories
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {categories
                    .filter((c) => c.active)
                    .map((cat) => {
                      const active = categorySlugs.includes(cat.slug)
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.slug)}
                          className={`flex min-h-11 items-center justify-between rounded-2xl border px-3.5 text-xs font-bold ${
                            active
                              ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                              : 'border-[#DCDDD5] bg-[#F6F6F1] text-[#161822]'
                          }`}
                        >
                          <span>{t(`categories.${cat.slug}`, { defaultValue: cat.name })}</span>
                          {active && <Check className="h-3.5 w-3.5 text-[#DBF86D]" />}
                        </button>
                      )
                    })}
                </div>
              </div>

              <div>
                <label htmlFor="wo-skills" className="block text-xs font-bold text-[#757781] uppercase">
                  Specific skills (comma separated)
                </label>
                <input
                  id="wo-skills"
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="Breaker board repair, UPS wiring, Earthing test"
                  className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                />
              </div>

              <div>
                <label htmlFor="wo-exp" className="block text-xs font-bold text-[#757781] uppercase">
                  Years of practical experience
                </label>
                <input
                  id="wo-exp"
                  type="number"
                  min={0}
                  max={60}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="mt-1.5 min-h-12 w-36 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold">Service Areas &amp; Availability</h2>
              <div>
                <label htmlFor="wo-city" className="block text-xs font-bold text-[#757781] uppercase">
                  {t('auth.city')}
                </label>
                <select
                  id="wo-city"
                  value={cityId}
                  onChange={(e) => {
                    const nextCity = e.target.value
                    setCityId(nextCity)
                    setServiceAreaIds([getAreasForCity(nextCity)[0]?.id].filter(Boolean) as string[])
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
                <p className="text-xs font-bold text-[#757781] uppercase">
                  Neighborhoods you serve
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {cityAreas.map((area) => {
                    const checked = serviceAreaIds.includes(area.id)
                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => toggleArea(area.id)}
                        className={`flex min-h-11 items-center justify-between rounded-2xl border px-4 text-sm font-semibold ${
                          checked
                            ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                            : 'border-[#DCDDD5] bg-[#F6F6F1] text-[#161822]'
                        }`}
                      >
                        <span>{area.name}</span>
                        {checked && <Check className="h-4 w-4 text-[#DBF86D]" />}
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="flex min-h-12 cursor-pointer items-center justify-between rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4">
                <span className="text-sm font-bold">Available for new job requests now</span>
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="h-5 w-5 accent-[#3044EE]"
                />
              </label>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h2 className="font-display text-2xl font-bold">Pricing, Bio &amp; Portfolio</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wo-price" className="block text-xs font-bold text-[#757781] uppercase">
                    Starting visit / base rate (PKR)
                  </label>
                  <input
                    id="wo-price"
                    type="number"
                    min={0}
                    value={startingPricePkr}
                    onChange={(e) => setStartingPricePkr(e.target.value)}
                    className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="wo-pnote" className="block text-xs font-bold text-[#757781] uppercase">
                    Pricing note
                  </label>
                  <input
                    id="wo-pnote"
                    type="text"
                    value={pricingNote}
                    onChange={(e) => setPricingNote(e.target.value)}
                    className="mt-1.5 min-h-12 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wo-bio" className="block text-xs font-bold text-[#757781] uppercase">
                  Professional description
                </label>
                <textarea
                  id="wo-bio"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your tools, specialties, and work discipline."
                  className="mt-1.5 w-full rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] p-4 text-sm"
                />
              </div>

              <div className="border-t border-[#DCDDD5] pt-5">
                <p className="text-xs font-bold text-[#757781] uppercase">
                  Portfolio item (optional)
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={portfolioTitle}
                    onChange={(e) => setPortfolioTitle(e.target.value)}
                    placeholder="Project title"
                    className="min-h-11 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                  />
                  <input
                    type="text"
                    value={portfolioSummary}
                    onChange={(e) => setPortfolioSummary(e.target.value)}
                    placeholder="Short result summary"
                    className="min-h-11 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-3.5 text-sm"
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#DCDDD5] px-3.5 text-xs font-bold">
                    <ImagePlus className="h-3.5 w-3.5 text-[#3044EE]" />
                    <span>{portfolioImage ? 'Photo attached' : 'Attach work photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleImagePick(e, setPortfolioImage)}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={addPortfolioEntry}
                    className="min-h-10 rounded-full bg-[#3044EE] px-5 text-xs font-bold text-[#FFFFFF]"
                  >
                    Add to portfolio
                  </button>
                </div>

                {portfolio.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {portfolio.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 py-2 text-xs"
                      >
                        <span className="font-bold">{item.title}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPortfolio((prev) => prev.filter((p) => p.id !== item.id))
                          }
                          className="font-bold text-[#C83232]"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-5 rounded-2xl border border-[#C83232] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#C83232]">
              {error}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-[#DCDDD5] pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#DCDDD5] px-5 text-xs font-bold"
              >
                <ArrowLeft className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                <span>{t('worker.previousBtn')}</span>
              </button>
            ) : (
              <span />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF] hover:bg-[#161822]"
              >
                <span>{t('worker.continueBtn')}</span>
                <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveProfile()}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#DBF86D] px-7 text-sm font-bold text-[#161822] hover:bg-[#3044EE] hover:text-[#FFFFFF]"
              >
                <span>{saving ? '...' : t('worker.saveAndFinish')}</span>
              </button>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
