import type { RefObject } from 'react'
import { BittenRotiMark } from './BittenRotiMark'

export interface RoziRotiLogoProps {
  theme?: 'light' | 'dark' | 'blue'
  size?: 'sm' | 'md' | 'lg' | 'hero' | 'footer'
  rotiRef?: RefObject<HTMLSpanElement | null>
  markHeroRoti?: boolean
  markNavSlot?: boolean
  hideRoti?: boolean
  hideLetters?: boolean
  className?: string
}

const SIZE_MAP = {
  sm: {
    text: 'text-xl tracking-[-0.045em]',
    roti: 'w-[18px] h-[18px] mx-[0.02em] translate-y-[0.055em]',
  },
  md: {
    text: 'text-2xl sm:text-[1.6rem] tracking-[-0.045em]',
    roti: 'w-[21px] h-[21px] sm:w-[23px] sm:h-[23px] mx-[0.02em] translate-y-[0.055em]',
  },
  lg: {
    text: 'text-4xl sm:text-5xl tracking-[-0.05em]',
    roti: 'w-[34px] h-[34px] sm:w-[44px] sm:h-[44px] mx-[0.03em] translate-y-[0.055em]',
  },
  hero: {
    text: 'text-[clamp(3.6rem,17.2vw,16.5rem)] leading-[0.88] tracking-[-0.055em]',
    roti: 'w-[clamp(2.85rem,13.6vw,13.1rem)] h-[clamp(2.85rem,13.6vw,13.1rem)] mx-[0.018em] translate-y-[0.06em]',
  },
  footer: {
    text: 'text-[clamp(3.4rem,15.5vw,14rem)] leading-[0.88] tracking-[-0.055em]',
    roti: 'w-[clamp(2.7rem,12.2vw,11rem)] h-[clamp(2.7rem,12.2vw,11rem)] mx-[0.02em] translate-y-[0.06em]',
  },
} as const

/**
 * Approved "rozi roti." wordmark where the first "o" in "rozi" is replaced
 * by the natural toasted bitten-roti emblem. Always rendered LTR so Latin letter
 * order and roti position remain intact in Urdu RTL layouts.
 */
export function RoziRotiLogo({
  theme = 'light',
  size = 'md',
  rotiRef,
  markHeroRoti = false,
  markNavSlot = false,
  hideRoti = false,
  hideLetters = false,
  className = '',
}: RoziRotiLogoProps) {
  const styles = SIZE_MAP[size]
  const textColor =
    theme === 'light' ? 'text-[#161822]' : 'text-[#FFFFFF]'
  const dotColor =
    theme === 'light' ? 'text-[#3044EE]' : 'text-[#DBF86D]'

  return (
    <span
      dir="ltr"
      data-nav-wordmark={markNavSlot ? 'true' : undefined}
      className={`inline-flex items-baseline font-display font-bold select-none whitespace-nowrap ${styles.text} ${textColor} ${className}`}
      aria-label="rozi roti."
    >
      <span
        data-hero-letter={markHeroRoti ? 'true' : undefined}
        className={`transition-opacity duration-500 ${
          hideLetters ? 'opacity-0' : 'opacity-100'
        }`}
      >
        r
      </span>
      <span
        ref={rotiRef}
        data-hero-roti={markHeroRoti ? 'true' : undefined}
        className={`inline-flex shrink-0 items-center justify-center self-center ${styles.roti} ${
          hideRoti ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <BittenRotiMark className="h-full w-full" variant="color" decorative />
      </span>
      <span
        data-hero-letter={markHeroRoti ? 'true' : undefined}
        className={`transition-opacity duration-500 ${
          hideLetters ? 'opacity-0' : 'opacity-100'
        }`}
      >
        zi&nbsp;roti
        <span className={dotColor}>.</span>
      </span>
    </span>
  )
}
