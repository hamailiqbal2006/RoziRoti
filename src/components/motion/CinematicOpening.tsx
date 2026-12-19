import gsap from 'gsap'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BittenRotiMark } from '../brand/BittenRotiMark'

interface CinematicOpeningProps {
  active: boolean
  onRotiRevealed: () => void
  onComplete: () => void
}

/**
 * Pure black (#000000) opening curtain that contracts directly toward the
 * center of the viewport / first "o" in the centered giant "rozi roti." wordmark,
 * revealing Electric Blue (#3044EE) around it, morphing into the toasted
 * bitten-roti emblem, and stopping on the fullscreen brand composition.
 */
export function CinematicOpening({
  active,
  onRotiRevealed,
  onComplete,
}: CinematicOpeningProps) {
  const { t } = useTranslation()
  const backdropRef = useRef<HTMLDivElement | null>(null)
  const rotiWrapRef = useRef<HTMLDivElement | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const completedRef = useRef(false)
  const [visible, setVisible] = useState(active)

  const finishIntro = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    timelineRef.current?.kill()
    document.documentElement.style.overflow = ''
    document.documentElement.setAttribute('data-intro-ready', 'done')
    try {
      window.sessionStorage.setItem('rr_intro_played', '1')
    } catch {
      // ignore storage errors
    }
    onRotiRevealed()
    setVisible(false)
    onComplete()
  }, [onComplete, onRotiRevealed])

  useLayoutEffect(() => {
    if (!active) return
    completedRef.current = false

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      finishIntro()
      return
    }

    const backdrop = backdropRef.current
    const rotiWrap = rotiWrapRef.current
    if (!backdrop || !rotiWrap) {
      finishIntro()
      return
    }

    document.documentElement.style.overflow = 'hidden'

    const measureHeroRoti = () => {
      const targetEl = document.querySelector<HTMLElement>('[data-hero-roti="true"]')
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          return {
            cx: rect.left + rect.width / 2,
            cy: rect.top + rect.height / 2,
            r: Math.max(rect.width, rect.height) / 2,
          }
        }
      }
      return {
        cx: window.innerWidth / 2,
        cy: window.innerHeight / 2,
        r: Math.min(window.innerWidth * 0.08, 100),
      }
    }

    const vw = window.innerWidth
    const vh = window.innerHeight
    const startR = Math.hypot(vw, vh) * 0.72

    const state = {
      cx: vw / 2,
      cy: vh / 2,
      r: startR,
      blackOpacity: 1,
      rotiOpacity: 0,
      rotiRotation: -14,
    }

    const syncFrame = () => {
      backdrop.style.clipPath = `circle(${state.r.toFixed(2)}px at ${state.cx.toFixed(2)}px ${state.cy.toFixed(2)}px)`
      backdrop.style.opacity = String(state.blackOpacity)

      const d = state.r * 2
      rotiWrap.style.width = `${d.toFixed(2)}px`
      rotiWrap.style.height = `${d.toFixed(2)}px`
      rotiWrap.style.transform = `translate3d(${(state.cx - state.r).toFixed(2)}px, ${(state.cy - state.r).toFixed(2)}px, 0) rotate(${state.rotiRotation.toFixed(2)}deg)`
      rotiWrap.style.opacity = String(state.rotiOpacity)
    }

    syncFrame()

    const tl = gsap.timeline({
      onUpdate: syncFrame,
      onComplete: () => {
        onRotiRevealed()
        gsap.to(rotiWrap, {
          opacity: 0,
          duration: 0.16,
          ease: 'power1.out',
          onComplete: finishIntro,
        })
      },
    })

    timelineRef.current = tl

    // Stage 1-2: brief pure black beat, then contract toward center / hero roti target
    tl.to(state, {
      r: () => Math.max(measureHeroRoti().r * 1.45, Math.min(vw, vh) * 0.18),
      duration: 1.05,
      delay: 0.25,
      ease: 'expo.inOut',
    })

    // Stage 3: settle precisely into hero wordmark's first "o" slot & reveal toasted roti
    tl.to(state, {
      cx: () => measureHeroRoti().cx,
      cy: () => measureHeroRoti().cy,
      r: () => measureHeroRoti().r,
      rotiRotation: 0,
      duration: 0.72,
      ease: 'power3.inOut',
    })

    tl.to(
      state,
      {
        rotiOpacity: 1,
        blackOpacity: 0,
        duration: 0.48,
        ease: 'power2.out',
      },
      '-=0.48',
    )

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishIntro()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      tl.kill()
      gsap.killTweensOf(rotiWrap)
      document.documentElement.style.overflow = ''
    }
  }, [active, finishIntro, onRotiRevealed])

  if (!active || !visible) return null

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[90]"
      aria-label="Rozi Roti opening animation"
    >
      <div
        ref={backdropRef}
        className="pointer-events-auto fixed inset-0 bg-[#000000]"
        style={{ willChange: 'clip-path, opacity' }}
      />

      <div
        ref={rotiWrapRef}
        className="pointer-events-none fixed top-0 left-0"
        style={{ opacity: 0, willChange: 'transform, width, height, opacity' }}
        aria-hidden="true"
      >
        <BittenRotiMark className="h-full w-full" variant="color" decorative />
      </div>

      <button
        type="button"
        onClick={finishIntro}
        className="pointer-events-auto fixed end-5 bottom-5 z-[100] min-h-11 rounded-full border border-[#FFFFFF]/25 bg-[#161822]/90 px-5 py-2 text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#DBF86D] hover:text-[#DBF86D]"
      >
        {t('intro.skip')}
      </button>
    </div>
  )
}

