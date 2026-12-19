import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../app/App'
import { setAppLanguage } from '../i18n'
import { JOB_STATUSES, USER_ROLES } from '../lib/constants'
import { formatDistanceKm, formatPkr } from '../lib/formatting'
import { budgetPkrSchema, coordinatesSchema } from '../lib/validation'

afterEach(() => {
  cleanup()
})

describe('Phase 0 core utilities', () => {
  it('formats PKR currency in English and Urdu', () => {
    expect(formatPkr(1200, 'en')).toBe('Rs 1,200')
    expect(formatPkr(1200, 'ur')).toContain('1,200')
    expect(formatPkr(1200, 'ur')).toContain('روپے')
  })

  it('formats approximate distance in km', () => {
    expect(formatDistanceKm(2.34, 'en')).toBe('~2.3 km')
    expect(formatDistanceKm(2.34, 'ur')).toContain('2.3')
  })

  it('validates positive integer PKR budgets and coordinates', () => {
    expect(budgetPkrSchema.safeParse(1200).success).toBe(true)
    expect(budgetPkrSchema.safeParse(0).success).toBe(false)
    expect(budgetPkrSchema.safeParse(1200.5).success).toBe(false)
    expect(coordinatesSchema.safeParse({ lat: 24.8607, lng: 67.0011 }).success).toBe(true)
    expect(coordinatesSchema.safeParse({ lat: 95, lng: 67 }).success).toBe(false)
  })

  it('exposes canonical roles and job statuses', () => {
    expect(USER_ROLES.HIRE).toBe('hire')
    expect(USER_ROLES.WORK).toBe('work')
    expect(JOB_STATUSES.OPEN).toBe('OPEN')
    expect(JOB_STATUSES.COMPLETED).toBe('COMPLETED')
  })
})

describe('Phase 0 bilingual shell', () => {
  it('switches between English LTR and Urdu RTL without reload', async () => {
    await setAppLanguage('en')
    render(<App />)

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByText('Good work starts nearby.')).toBeInTheDocument()

    const toggle = screen.getByRole('button', { name: /switch language/i })
    fireEvent.click(toggle)

    expect(document.documentElement.lang).toBe('ur')
    expect(document.documentElement.dir).toBe('rtl')
    expect(
      await screen.findByText('اچھے کام کی شروعات آپ کے محلے سے'),
    ).toBeInTheDocument()
  })
})
