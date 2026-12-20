import { SampleWorkers } from '../components/worker/SampleWorkers'
import { serviceMatches } from '../lib/serviceSearch'
import { compareWorkers } from '../lib/workerRanking'
import { Check, MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { CategoryIcon } from '../components/brand/CategoryIcon'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { LocationModal } from '../components/location/LocationModal'
import { useApp } from '../context/useApp'
import { coversArea, getAreaById, getAreasForCity, getCityById, PAKISTAN_CITIES } from '../data/catalog'
import { formatPkr } from '../lib/formatting'

import { WorkerCard } from '../components/worker/WorkerCard'

export function MarketplacePage() {
  const { t, i18n } = useTranslation()
  const { categories, workerProfiles, allProfiles, reviews, location, setLocation } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialCategory = searchParams.get('category') ?? 'all'
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory)
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q')??'')
  const [availableOnly, setAvailableOnly] = useState(true)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [locationModalOpen, setLocationModalOpen] = useState(false)

  const isUrdu = i18n.language === 'ur'

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories],
  )
  const selectedCity = getCityById(location.cityId) ?? PAKISTAN_CITIES[0]
  const cityLabel = t(`cities.${selectedCity.id}`, { defaultValue: selectedCity.name })
  const cityAreas = getAreasForCity(selectedCity.id)
  const selectedArea = getAreaById(location.areaId)

  const suspendedUserIds = useMemo(
    () => new Set(allProfiles.filter((p) => p.suspended).map((p) => p.id)),
    [allProfiles],
  )

  const filteredWorkers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return workerProfiles
      .filter((wp) => {
        if (suspendedUserIds.has(wp.userId)) return false
        if (wp.cityId !== location.cityId) return false
        if (!coversArea(wp,location.cityId,location.areaId)) return false
        if (selectedCategory !== 'all' && !wp.categorySlugs.includes(selectedCategory)) {
          return false
        }
        if (availableOnly && !wp.available) return false
        if(query && !serviceMatches(query,wp,wp.categorySlugs.map(slug=>t('categories.'+slug,{defaultValue:slug}))))return false
        return true
      })
.sort((a,b)=>compareWorkers(a,b,reviews))
  }, [
    availableOnly,
    location.areaId,
    location.cityId,
    searchQuery,
    selectedCategory,
    suspendedUserIds,
    t,
    workerProfiles,
    reviews,
  ])

  const comparedWorkers = useMemo(
    () => workerProfiles.filter((wp) => compareIds.includes(wp.userId)),
    [compareIds, workerProfiles],
  )

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug)
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') {
      next.delete('category')
    } else {
      next.set('category', slug)
    }
    setSearchParams(next, { replace: true })
  }

  const toggleCompare = (userId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(userId)) return prev.filter((id) => id !== userId)
      if (prev.length >= 3) return [...prev.slice(1), userId]
      return [...prev, userId]
    })
  }

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto max-w-[1440px] px-[4%] pt-24 pb-16 sm:pt-28">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCDDD5] pb-5"><h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">{t('marketplace.title',{city:cityLabel})}</h1><button type="button" onClick={()=>setLocationModalOpen(true)} className="flex min-h-12 items-center gap-2 rounded-full border bg-white px-4 text-sm font-bold"><MapPin className="size-4 text-[#3044EE]"/>{selectedArea?t('areas.'+selectedArea.id,{defaultValue:selectedArea.name}):cityLabel}</button></div>
        {/* Search & Filter Toolbar */}
        <section aria-label="Search and filter workers" className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2 text-[#757781]" />
              <label htmlFor="marketplace-search" className="sr-only">
                {t('marketplace.searchPlaceholder')}
              </label>
              <input
                id="marketplace-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isUrdu?'پنکھا خراب ہے، دروازہ بنوانا ہے…':'Try pankha kharab hai, door repair…'}
                className="min-h-12 w-full rounded-full border border-[#DCDDD5] bg-[#FFFFFF] ps-11 pe-5 text-sm text-[#161822] placeholder:text-[#757781]"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="marketplace-area-select" className="sr-only">
                {t('location.areaLabel', { city: cityLabel })}
              </label>
              <select
                id="marketplace-area-select"
                value={location.areaId ?? ''}
                onChange={(e) =>
                  setLocation({
                    ...location,
                    areaId: e.target.value || null,
                    source: 'manual',
                  })
                }
                className="min-h-12 w-full rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#161822]"
              >
                <option value="">{t('location.allAreasInCity', { city: cityLabel })}</option>
                {cityAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {t(`areas.${area.id}`, { defaultValue: area.name })}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                aria-pressed={availableOnly}
                className={`flex min-h-12 w-full items-center justify-between rounded-full border px-5 text-sm font-bold transition-colors ${
                  availableOnly
                    ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                    : 'border-[#DCDDD5] bg-[#FFFFFF] text-[#161822] hover:border-[#3044EE]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>{t('marketplace.availableOnly')}</span>
                </span>
                {availableOnly && <Check className="h-4 w-4 text-[#DBF86D]" />}
              </button>
            </div>
          </div>

          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                  : 'border-[#DCDDD5] bg-[#FFFFFF] text-[#161822] hover:border-[#3044EE]'
              }`}
            >
              <CategoryIcon slug="all" className="h-3.5 w-3.5" />
              <span>{t('categories.all')}</span>
            </button>
            {activeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.slug)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                  selectedCategory === cat.slug
                    ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                    : 'border-[#DCDDD5] bg-[#FFFFFF] text-[#161822] hover:border-[#3044EE]'
                }`}
              >
                <CategoryIcon slug={cat.slug} className="h-3.5 w-3.5" />
                <span>{t(`categories.${cat.slug}`, { defaultValue: cat.name })}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#757781] uppercase">
          <span>{t('home.matchingCount', { count: filteredWorkers.length })}</span>
          {compareIds.length > 0 && (
            <span className="rounded-full bg-[#DBF86D] px-3 py-1 text-[#161822]">
              {compareIds.length} / 3
            </span>
          )}
        </div>

        {/* Comparison Table */}
        {comparedWorkers.length >= 2 && (
          <section aria-label={t('marketplace.comparingTitle')} className="rr-card mt-6 p-6">
            <div className="flex items-center justify-between border-b border-[#DCDDD5] pb-3">
              <h2 className="font-display text-lg font-bold text-[#161822]">
                {t('marketplace.comparingTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs font-bold text-[#3044EE] hover:underline"
              >
                {t('marketplace.clearComparison')}
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-[#DCDDD5] text-xs uppercase text-[#757781]">
                    <th className="py-2 pe-4">{t('marketplace.colPro')}</th>
                    <th className="py-2 pe-4">{t('marketplace.colExp')}</th>
                    <th className="py-2 pe-4">{t('marketplace.colPrice')}</th>
                    <th className="py-2 pe-4">{t('marketplace.colStatus')}</th>
                    <th className="py-2">{t('marketplace.colAction')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparedWorkers.map((cw) => (
                    <tr key={cw.userId} className="border-b border-[#DCDDD5]/60">
                      <td className="py-3 pe-4 font-bold text-[#161822]">
                        {cw.fullName}
                        <span className="block text-xs font-normal text-[#757781]">
                          {cw.profession}
                        </span>
                      </td>
                      <td className="py-3 pe-4">{t('pro.yearsExp', { count: cw.yearsExperience })}</td>
                      <td className="py-3 pe-4">
                        {cw.startingPricePkr ? formatPkr(cw.startingPricePkr) : t('pro.quoteOnRequest')}
                      </td>
                      <td className="py-3 pe-4">
                        {cw.reserved?t('pro.reserved'):cw.busy?t('pro.working'):cw.available ? t('pro.available') : t('pro.unavailable')}
                      </td>
                      <td className="py-3">
                        <Link
                          to={`/pros/${cw.userId}`}
                          className="font-bold text-[#3044EE] hover:underline"
                        >
                          {t('pro.viewProfile')}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Professionals 2-Column Grid */}
        {filteredWorkers.length === 0 ? (
          <div className="rr-card mt-8 p-10">
            <h2 className="font-display text-2xl font-bold text-[#161822]">
              {t('home.emptyTitle', { place: selectedArea ? t(`areas.${selectedArea.id}`, { defaultValue: selectedArea.name }) : cityLabel })}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#757781]">
              {t('home.emptyBody', { city: cityLabel })}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {location.areaId && (
                <button
                  type="button"
                  onClick={() => setLocation({ ...location, areaId: null })}
                  className="min-h-11 rounded-full bg-[#3044EE] px-5 py-2.5 text-sm font-bold text-[#FFFFFF]"
                >
                  {t('home.showAllCity', { city: cityLabel })}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all')
                  setSearchQuery('')
                  setAvailableOnly(false)
                  setSearchParams({}, { replace: true })
                }}
                className="min-h-11 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-5 py-2.5 text-sm font-bold text-[#161822]"
              >
                {t('home.resetFilters')}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredWorkers.map(pro=><WorkerCard key={pro.userId} worker={pro} reviews={reviews} compared={compareIds.includes(pro.userId)} onCompare={()=>toggleCompare(pro.userId)}/>)}
          </div>
        )}
          <SampleWorkers cityId={location.cityId} categories={activeCategories} category={selectedCategory} query={searchQuery} />
      </main>

      <SiteFooter />
      <LocationModal open={locationModalOpen} onClose={() => setLocationModalOpen(false)} />
    </div>
  )
}

