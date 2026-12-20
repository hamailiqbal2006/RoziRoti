import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Search,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { CategoryIcon } from '../components/brand/CategoryIcon'
import { RoziRotiLogo } from '../components/brand/RoziRotiLogo'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { LocationModal } from '../components/location/LocationModal'
import { CinematicOpening } from '../components/motion/CinematicOpening'
import { useApp } from '../context/useApp'
import { getAreaById, getCityById, PAKISTAN_CITIES } from '../data/catalog'
import { getInitials } from '../lib/formatting'

function shouldPlayIntroOnMount(): boolean {
  if (typeof window === 'undefined') return false
  const reduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) return false
  try {
    return window.sessionStorage.getItem('rr_intro_played') !== '1'
  } catch {
    return false
  }
}

export function HomePage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const {
    currentUser,
    categories,
    workerProfiles,
    allProfiles,
    location,
    setLocation,
    setAuthIntent,
  } = useApp()

  const [introActive, setIntroActive] = useState<boolean>(shouldPlayIntroOnMount)
  const [introRunKey, setIntroRunKey] = useState<number>(0)
  const [rotiRevealed, setRotiRevealed] = useState<boolean>(() => !shouldPlayIntroOnMount())
  const revealIntroRoti = useCallback(() => setRotiRevealed(true), [])
  const completeIntro = useCallback(() => setIntroActive(false), [])
  const [scrollProgress, setScrollProgress] = useState<number>(0)

  const [locationModalOpen, setLocationModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [showAllCategories, setShowAllCategories] = useState(false)

  const heroStageRef = useRef<HTMLElement | null>(null)
  const heroWordmarkRef = useRef<HTMLDivElement | null>(null)

  const isUrdu = i18n.language === 'ur'

  // Scroll-driven FLIP transformation from centered giant wordmark -> floating navbar logo slot
  useEffect(() => {
    const updateScrollTransform = () => {
      const stage = heroStageRef.current
      const heroLogo = heroWordmarkRef.current
      if (!stage || !heroLogo) return

      const runway = Math.max(280, Math.round(stage.offsetHeight * 0.88))
      const raw = Math.max(0, Math.min(1, window.scrollY / runway))
      setScrollProgress(raw)

      const navTarget = document.querySelector<HTMLElement>('[data-nav-wordmark="true"]')
      if (!navTarget) return

      const navRect = navTarget.getBoundingClientRect()
      const baseWidth = heroLogo.offsetWidth
      const baseHeight = heroLogo.offsetHeight
      if (baseWidth <= 0 || navRect.width <= 0) return

      // Hero wordmark starts dead center in viewport via fixed overlay (while scrollProgress < 0.94)
      const viewportCenterX = window.innerWidth / 2
      const viewportCenterY = window.innerHeight / 2
      const navCenterX = navRect.left + navRect.width / 2
      const navCenterY = navRect.top + navRect.height / 2

      const targetScale = navRect.width / baseWidth
      const currentScale = 1 + (targetScale - 1) * raw
      const currentDx = (navCenterX - viewportCenterX) * raw
      const currentDy = (navCenterY - viewportCenterY) * raw

      heroLogo.style.transform = `translate3d(${currentDx.toFixed(2)}px, ${currentDy.toFixed(2)}px, 0) scale(${currentScale.toFixed(4)})`
      // Hand off cleanly once docked inside navbar
      heroLogo.style.opacity = raw >= 0.94 ? '0' : '1'
      heroLogo.style.visibility = raw >= 0.94 ? 'hidden' : 'visible'
      // Transition letter ink cleanly from white on Electric Blue to dark Primary Ink on white navbar
      const swapInk = raw >= 0.62
      heroLogo.setAttribute('data-docking-ink', swapInk ? 'dark' : 'light')
      void baseHeight
    }

    updateScrollTransform()
    window.addEventListener('scroll', updateScrollTransform, { passive: true })
    window.addEventListener('resize', updateScrollTransform, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateScrollTransform)
      window.removeEventListener('resize', updateScrollTransform)
    }
  }, [i18n.language, rotiRevealed])

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories],
  )

  const visibleCategories = showAllCategories
    ? activeCategories
    : activeCategories.slice(0, 8)

  const selectedCity = getCityById(location.cityId) ?? PAKISTAN_CITIES[0]
  const selectedArea = getAreaById(location.areaId)
  const cityLabel = t(`cities.${selectedCity.id}`, { defaultValue: selectedCity.name })

  const suspendedIds = useMemo(
    () => new Set(allProfiles.filter((p) => p.suspended).map((p) => p.id)),
    [allProfiles],
  )

  const matchingProfessionals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return workerProfiles
      .filter((wp) => {
        if (suspendedIds.has(wp.userId)) return false
        if (wp.cityId !== location.cityId) return false
        if (location.areaId && !wp.serviceAreaIds.includes(location.areaId)) return false
        if (selectedCategory !== 'all' && !wp.categorySlugs.includes(selectedCategory)) {
          return false
        }
        if (query) {
          const catNames = wp.categorySlugs
            .map((slug) => t(`categories.${slug}`, { defaultValue: slug }))
            .join(' ')
          const haystack = [
            wp.fullName,
            wp.profession,
            wp.bio,
            ...wp.skills,
            ...wp.categorySlugs,
            catNames,
          ]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(query)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.available !== b.available) return a.available ? -1 : 1
        return b.yearsExperience - a.yearsExperience
      })
  }, [
    location.areaId,
    location.cityId,
    searchQuery,
    selectedCategory,
    suspendedIds,
    t,
    workerProfiles,
  ])

  const handleFindSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const target = document.getElementById('people-near-you')
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleRequestPro = (workerId: string) => {
    const targetUrl = `/request/new?worker=${workerId}`
    if (!currentUser) {
      setAuthIntent({
        redirectTo: targetUrl,
        action: 'request',
        targetWorkerId: workerId,
      })
      navigate('/auth/sign-in')
      return
    }
    navigate(targetUrl)
  }

  const handleReplayIntro = () => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    try {
      window.sessionStorage.removeItem('rr_intro_played')
    } catch {
      // ignore
    }
    setRotiRevealed(false)
    setIntroRunKey((k) => k + 1)
    setIntroActive(true)
  }

  const blueBackdropOpacity = Math.max(
    0,
    1 - Math.max(0, (scrollProgress - 0.5) / 0.42),
  )
  const scrollHintOpacity = Math.max(0, 1 - scrollProgress * 4)

  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <CinematicOpening
        key={introRunKey}
        active={introActive}
        onRotiRevealed={revealIntroRoti}
        onComplete={completeIntro}
      />

      <SiteHeader
        scrollRevealProgress={scrollProgress}
        hideLogoSlot={scrollProgress < 0.94}
      />

      {/* Centered giant wordmark (~85-90% width on desktop) transforming via scroll onto floating navbar */}
      <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center px-[4%]">
        <div
          ref={heroWordmarkRef}
          style={{ willChange: 'transform, opacity' }}
          className="relative flex items-center justify-center will-change-transform"
        >
          <RoziRotiLogo
            theme={scrollProgress >= 0.62 ? 'light' : 'blue'}
            size="hero"
            markHeroRoti
            hideRoti={!rotiRevealed}
            hideLetters={!rotiRevealed}
          />
        </div>
      </div>

      {/* SECTION 03 & 04: 100svh FULLSCREEN BRAND STAGE (STOPS ON WORDMARK UNTIL SCROLL) */}
      <section
        ref={heroStageRef}
        aria-label="Rozi Roti brand opening"
        className="relative flex h-[100svh] w-full flex-col items-center justify-end overflow-hidden px-[4%] pb-8"
      >
        {/* Electric Blue canvas fades smoothly into Porcelain White as visitor scrolls */}
        <div
          aria-hidden="true"
          style={{ opacity: blueBackdropOpacity }}
          className="pointer-events-none absolute inset-0 bg-[#3044EE]"
        />

        {/* Subtle scroll indicator beneath wordmark */}
        <button
          type="button"
          onClick={() => {
            const stageHeight = heroStageRef.current?.offsetHeight ?? window.innerHeight
            window.scrollTo({
              top: Math.round(stageHeight * 0.9),
              behavior: 'smooth',
            })
          }}
          style={{ opacity: rotiRevealed ? scrollHintOpacity : 0 }}
          className="relative z-20 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#FFFFFF]/30 px-5 py-2 text-xs font-semibold tracking-wide text-[#FFFFFF] transition-opacity duration-300 hover:border-[#DBF86D] hover:text-[#DBF86D]"
        >
          <span>{t('intro.scrollHint')}</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </section>

      <main className="bg-[#F6F6F1]">
        {/* SECTION 05: APPROVED ASYMMETRIC HIRING COMPOSITION */}
        <section
          id="hiring-canvas"
          className="mx-auto max-w-[1440px] scroll-mt-24 px-[4%] pt-4 pb-14 sm:pt-6 sm:pb-20"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* LEFT: Giant two-line editorial headline */}
            <div className="lg:col-span-7">
              <h1 className="rr-display-hero">
                <span className="block text-[#161822]">{t('home.headlineLine1')}</span>
                <span className="mt-1 block text-[#3044EE]">{t('home.headlineLine2')}</span>
              </h1>
            </div>

            {/* RIGHT: Compact Electric Blue search panel (24px rounded corners) */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleFindSubmit}
                className="rounded-[24px] bg-[#3044EE] p-6 text-[#FFFFFF] shadow-[0_24px_50px_-24px_rgba(48,68,238,0.55)] sm:p-8"
              >
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  {t('home.panelHeading')}
                </h2>

                <div className="mt-5 space-y-3">
                  <div>
                    <label htmlFor="home-location-btn" className="sr-only">
                      {t('home.selectLocation')}
                    </label>
                    <button
                      id="home-location-btn"
                      type="button"
                      onClick={() => setLocationModalOpen(true)}
                      className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-[#FFFFFF] px-4 text-start text-sm font-semibold text-[#161822] transition-colors hover:bg-[#F6F6F1]"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <MapPin className="h-4 w-4 shrink-0 text-[#3044EE]" />
                        <span className="truncate">
                          {selectedArea
                            ? `${cityLabel} — ${t(`areas.${selectedArea.id}`, { defaultValue: selectedArea.name })}`
                            : cityLabel}
                        </span>
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#757781]" />
                    </button>
                  </div>

                  <div className="relative">
                    <label htmlFor="home-service-search" className="sr-only">
                      {t('home.searchPlaceholder')}
                    </label>
                    <Search className="pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2 text-[#757781]" />
                    <input
                      id="home-service-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('home.searchPlaceholder')}
                      className="min-h-12 w-full rounded-2xl bg-[#FFFFFF] ps-11 pe-4 text-sm font-medium text-[#161822] placeholder:text-[#757781]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#DBF86D] px-6 text-sm font-bold text-[#161822] transition-colors hover:bg-[#FFFFFF]"
                  >
                    <span>{t('home.findProfessional')}</span>
                    <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* SECTION 06: EXPLORE BY SERVICE (Horizontal Rounded Category Controls) */}
        <section
          aria-labelledby="explore-services-heading"
          className="mx-auto max-w-[1440px] px-[4%] py-8 sm:py-12"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2
              id="explore-services-heading"
              className="rr-display-section text-[#161822]"
            >
              {t('home.exploreByService')}
            </h2>

            {activeCategories.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAllCategories((prev) => !prev)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-4 text-xs font-bold text-[#161822] transition-colors hover:border-[#3044EE]"
              >
                <span>
                  {showAllCategories ? t('home.fewerCategories') : t('home.moreCategories')}
                </span>
                {showAllCategories ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5 sm:gap-3">
            {/* All services pill */}
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              aria-pressed={selectedCategory === 'all'}
              className={`inline-flex min-h-12 items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                  : 'border-[#DCDDD5] bg-[#FFFFFF] text-[#161822] hover:border-[#3044EE]'
              }`}
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                  selectedCategory === 'all'
                    ? 'bg-[#DBF86D] text-[#161822]'
                    : 'bg-[#F6F6F1] text-[#3044EE]'
                }`}
              >
                <CategoryIcon slug="all" className="h-3.5 w-3.5" />
              </span>
              <span>{t('categories.all')}</span>
            </button>

            {visibleCategories.map((cat) => {
              const selected = selectedCategory === cat.slug
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-12 items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
                    selected
                      ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                      : 'border-[#DCDDD5] bg-[#FFFFFF] text-[#161822] hover:border-[#3044EE]'
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                      selected
                        ? 'bg-[#DBF86D] text-[#161822]'
                        : 'bg-[#F6F6F1] text-[#161822]'
                    }`}
                  >
                    <CategoryIcon slug={cat.slug} className="h-3.5 w-3.5" />
                  </span>
                  <span>{t(`categories.${cat.slug}`, { defaultValue: cat.name })}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* SECTION 07: PEOPLE NEAR YOU (2-Col Desktop, 1-Col Mobile White Cards) */}
        <section
          id="people-near-you"
          aria-labelledby="people-near-you-heading"
          className="mx-auto max-w-[1440px] px-[4%] py-10 sm:py-14"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#DCDDD5] pb-6 sm:flex-row sm:items-end">
            <div>
              <h2
                id="people-near-you-heading"
                className="rr-display-section text-[#161822]"
              >
                {t('home.peopleNearYou')}
              </h2>
              <p className="mt-2 text-sm font-medium text-[#757781]">
                {selectedArea ? `${cityLabel} · ${t(`areas.${selectedArea.id}`, { defaultValue: selectedArea.name })}` : cityLabel} —{' '}
                {t('home.matchingCount', { count: matchingProfessionals.length })}
              </p>
            </div>

            <Link
              to="/marketplace"
              className="inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-5 text-xs font-bold text-[#161822] transition-colors hover:border-[#3044EE] hover:text-[#3044EE] sm:self-auto"
            >
              <span>{t('nav.exploreServices')}</span>
              <ArrowRight className={`h-3.5 w-3.5 ${isUrdu ? 'rotate-180' : ''}`} />
            </Link>
          </div>

          {matchingProfessionals.length === 0 ? (
            <div className="rr-card mt-8 p-8 sm:p-10">
              <h3 className="font-display text-2xl font-bold text-[#161822]">
                {t('home.emptyTitle', {
                  place: selectedArea ? t(`areas.${selectedArea.id}`, { defaultValue: selectedArea.name }) : cityLabel,
                })}
              </h3>
              <p className="mt-2 max-w-xl text-sm text-[#757781]">
                {t('home.emptyBody', { city: cityLabel })}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {location.areaId && (
                  <button
                    type="button"
                    onClick={() => setLocation({ ...location, areaId: null })}
                    className="min-h-11 rounded-full bg-[#3044EE] px-5 text-xs font-bold text-[#FFFFFF]"
                  >
                    {t('home.showAllCity', { city: cityLabel })}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all')
                    setSearchQuery('')
                  }}
                  className="min-h-11 rounded-full border border-[#DCDDD5] bg-[#F6F6F1] px-5 text-xs font-bold text-[#161822]"
                >
                  {t('home.resetFilters')}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
              {matchingProfessionals.map((pro) => {
                const areaNames = pro.serviceAreaIds
                  .map((aid) => { const area = getAreaById(aid); return area ? t(`areas.${aid}`, { defaultValue: area.name }) : undefined })
                  .filter(Boolean)
                  .join(', ')

                return (
                  <article
                    key={pro.userId}
                    className="rr-card flex flex-col justify-between p-6 transition-colors hover:border-[#3044EE]/50 sm:p-7"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-4">
                          {pro.avatarUrl ? (
                            <img
                              src={pro.avatarUrl}
                              alt={pro.fullName}
                              className="h-14 w-14 rounded-2xl object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#161822] font-display text-base font-bold text-[#DBF86D]">
                              {getInitials(pro.fullName)}
                            </div>
                          )}
                          <div>
                            <h3 className="font-display text-xl font-bold text-[#161822]">
                              {pro.fullName}
                            </h3>
                            <p className="text-sm font-medium text-[#757781]">
                              {pro.profession}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                              pro.available
                                ? 'bg-[#DBF86D] text-[#161822]'
                                : 'bg-[#F6F6F1] text-[#757781]'
                            }`}
                          >
                            {pro.available ? t('pro.available') : t('pro.unavailable')}
                          </span>
                          {pro.isDemo && (
                            <span className="text-[10px] font-semibold text-[#757781] uppercase">
                              {t('pro.demoProfile')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#757781]">
                        {pro.yearsExperience > 0 && (
                          <span>{t('pro.yearsExp', { count: pro.yearsExperience })}</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#3044EE]" />
                          {areaNames || cityLabel}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {pro.skills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-[#DCDDD5] bg-[#F6F6F1] px-3 py-1 text-xs font-medium text-[#161822]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#DCDDD5] pt-4">
                      <button
                        type="button"
                        onClick={() => handleRequestPro(pro.userId)}
                        className="min-h-11 flex-1 rounded-full bg-[#3044EE] px-5 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822]"
                      >
                        {t('pro.requestService')}
                      </button>
                      <Link
                        to={`/pros/${pro.userId}`}
                        className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-5 text-sm font-bold text-[#161822] transition-colors hover:border-[#3044EE]"
                      >
                        {t('pro.viewProfile')}
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* SECTION 11: BOLD ELECTRIC LIME WORKER RECRUITMENT SECTION */}
        <section className="mx-auto max-w-[1440px] px-[4%] pt-6 pb-16 sm:pb-24">
          <div className="relative overflow-hidden rounded-[28px] bg-[#DBF86D] p-8 text-[#161822] sm:p-14 lg:p-16">
            <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="rr-display-hero text-[#161822]">
                  {t('home.workerHeadline1')}
                  <br />
                  {t('home.workerHeadline2')}
                </h2>
                <p className="mt-5 max-w-lg text-base font-medium leading-relaxed text-[#161822]/85 sm:text-lg">
                  {t('home.workerSubtitle')}
                </p>
                <div className="mt-8">
                  <Link
                    to="/worker"
                    className="inline-flex min-h-13 items-center gap-2.5 rounded-full bg-[#161822] px-8 py-3.5 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#3044EE]"
                  >
                    <span>{t('home.becomeProfessional')}</span>
                    <ArrowRight className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                  </Link>
                </div>
              </div>

              {/* Abstract ascending Electric Blue shapes */}
              <div
                aria-hidden="true"
                className="flex h-36 items-end justify-end gap-3 sm:h-52 lg:col-span-5"
              >
                <div className="h-[38%] w-12 rounded-t-2xl bg-[#3044EE]/80 sm:w-16" />
                <div className="h-[58%] w-12 rounded-t-2xl bg-[#3044EE]/90 sm:w-16" />
                <div className="h-[78%] w-12 rounded-t-2xl bg-[#3044EE] sm:w-16" />
                <div className="h-full w-12 rounded-t-2xl bg-[#161822] sm:w-16" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter onReplayIntro={handleReplayIntro} />
      <LocationModal open={locationModalOpen} onClose={() => setLocationModalOpen(false)} />
    </div>
  )
}

