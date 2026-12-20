import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../app/App'
import { RoziRotiLogo } from '../components/brand/RoziRotiLogo'
import { coversArea, findNearestArea, matchSupportedLocation } from '../data/catalog'
import { setAppLanguage } from '../i18n'
import { normalizePakistaniPhone } from '../lib/phoneAuth'
import { formatPkr } from '../lib/formatting'
import {
  ALLOWED_BOOKING_TRANSITIONS,
  createInitialDemoState,
  DEMO_CREDENTIALS,
  resetDemoState,
} from '../services/demoStore'

beforeEach(async () => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  window.sessionStorage.setItem('rr_intro_played', '1')
  resetDemoState()
  await setAppLanguage('en')
})

afterEach(() => {
  cleanup()
})

describe('Rozi Roti Brand, i18n & Location Catalog', () => {
  it('renders custom bitten-roti wordmark always in LTR', () => {
    render(<RoziRotiLogo markHeroRoti />)
    const logo = screen.getByLabelText('rozi roti.')
    expect(logo).toBeInTheDocument()
    expect(logo).toHaveAttribute('dir', 'ltr')
  })

  it('switches cleanly between English LTR and Urdu RTL', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(await screen.findByText('Good people.')).toBeInTheDocument()
    expect(screen.getByText('Nearby.')).toBeInTheDocument()
    expect(screen.getByText('What do you need?')).toBeInTheDocument()

    const urduBtns = screen.getAllByRole('button', { name: 'Switch to Urdu' })
    fireEvent.click(urduBtns[0])

    expect(await screen.findByText('بہترین لوگ۔')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('ur')
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByText('آپ کے قریب۔')).toBeInTheDocument()
  })

  it('matches Pakistani coordinates to nearest neighborhood', () => {
    const khi = findNearestArea(24.8054, 67.0321)
    expect(khi.city.slug).toBe('karachi')
    expect(khi.area.name).toContain('DHA')

    const lhr = findNearestArea(31.5117, 74.3497)
    expect(lhr.city.slug).toBe('lahore')
  })

  it('matches supported GPS cities without guessing distant areas', () => {
    expect(matchSupportedLocation(28.42, 70.30, 50)?.cityId).toBe('city-ryk')
    expect(matchSupportedLocation(28.42, 70.30, 5000)?.areaId).toBeNull()
    expect(matchSupportedLocation(51.5, -0.12, 10)).toBeNull()
  })

  it('formats PKR currency cleanly', () => {
    expect(formatPkr(1600)).toBe('PKR 1,600')
  })
})

describe('Booking Lifecycle & Demo Data Integrity', () => {
  it('enforces strict booking lifecycle transitions', () => {
    expect(ALLOWED_BOOKING_TRANSITIONS.Requested).toEqual(['Discussing', 'Rejected', 'Cancelled'])
    expect(ALLOWED_BOOKING_TRANSITIONS.Quoted).toEqual(['In progress', 'Rejected', 'Cancelled'])
    expect(ALLOWED_BOOKING_TRANSITIONS.Confirmed).toEqual(['In progress', 'Cancelled'])
    expect(ALLOWED_BOOKING_TRANSITIONS['In progress']).toEqual(['Completed'])
    expect(ALLOWED_BOOKING_TRANSITIONS.Completed).toEqual([])
    expect(ALLOWED_BOOKING_TRANSITIONS.Cancelled).toEqual([])
  })

  it('labels seeded worker profiles explicitly as demo profiles', () => {
    const state = createInitialDemoState()
    expect(state.workerProfiles.length).toBeGreaterThanOrEqual(6)
    expect(state.workerProfiles.every((w) => w.isDemo)).toBe(true)
  })
})

describe('Marketplace, Auth Intent & Authorization Boundaries', () => {
  it('allows guest browsing and signs in to customer dashboard', async () => {
    window.history.pushState({}, '', '/marketplace')
    render(<App />)

    expect(await screen.findByText(/Workers in Karachi\./i)).toBeInTheDocument()
    expect(screen.getByText('Tariq Mahmood')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('link', { name: /Sign in/i })[0])
    expect(await screen.findByText(/Welcome back\./i)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: DEMO_CREDENTIALS.customer.email },
    })
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: DEMO_CREDENTIALS.customer.password },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }))

    expect(await screen.findByText(/Customer Account/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ayesha Khan' })).toBeInTheDocument()
  })

  it('preserves intended hire action across guest authentication', async () => {
    window.history.pushState({}, '', '/pros/usr-wrk-tariq')
    render(<App />)

    const requestBtn = await screen.findByRole('button', { name: /Request service/i })
    fireEvent.click(requestBtn)

    expect(await screen.findByText(/Welcome back\./i)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: DEMO_CREDENTIALS.customer.email },
    })
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: DEMO_CREDENTIALS.customer.password },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }))

    expect(await screen.findByRole('heading', { name: /Start a conversation\./i })).toBeInTheDocument()
  })

  it('blocks unauthorized customer access to /admin route', async () => {
    window.localStorage.setItem('roziroti.session.userId', 'usr-cust-ayesha')
    window.history.pushState({}, '', '/admin')
    render(<App />)

    expect(await screen.findByText(/Customer Account/i)).toBeInTheDocument()
    expect(screen.queryByText(/Platform Moderation/i)).not.toBeInTheDocument()
  })
})


describe('Citywide coverage',()=>{
  it('covers listed and unlisted neighborhoods only in the selected city',()=>{
    const w={cityId:'city-ryk',serviceAreaIds:['city-ryk:all']}
    expect(coversArea(w,'city-ryk','area-ryk-model')).toBe(true)
    expect(coversArea(w,'city-ryk','city-ryk:other')).toBe(true)
    expect(coversArea(w,'city-lhr','area-lhr-dha')).toBe(false)
    expect(coversArea({cityId:'city-ryk',serviceAreaIds:['area-ryk-central']},'city-ryk','city-ryk:other')).toBe(false)
  })
})
describe('Simple registration wizard', () => {
  it('uses three steps, regional choices, and a bilingual CNIC placeholder', async () => {
    window.history.pushState({}, '', '/worker/register')
    render(<App />)
    expect(await screen.findByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Test Worker' } })
    fireEvent.change(screen.getByLabelText('Mobile number'),{target:{value:'03001234567'}})
    fireEvent.click(screen.getByRole('button', {name:'Continue'}))
    expect(await screen.findByRole('progressbar')).toHaveAttribute('aria-valuenow','2')
    fireEvent.change(screen.getByLabelText('Province / region'), {target:{value:'Punjab'}})
    fireEvent.change(screen.getByLabelText('City or district'), {target:{value:'city-ryk'}})
    expect(screen.getByLabelText('Area / neighborhood')).toHaveValue('area-ryk-central')
    fireEvent.click(screen.getByRole('button',{name:'Continue'}))
    expect(await screen.findByRole('progressbar')).toHaveAttribute('aria-valuenow','3')
    fireEvent.click(screen.getByRole('button',{name:/CNIC verification/}))
    expect(screen.getByRole('dialog')).toHaveTextContent('No CNIC information is collected')
    fireEvent.click(screen.getByRole('button',{name:'Got it'}))
    fireEvent.click(screen.getByRole('button',{name:/Police clearance/}))
    expect(screen.getByRole('dialog')).toHaveTextContent('No police clearance documents are collected')
    fireEvent.click(screen.getByRole('button',{name:'Got it'}))
    fireEvent.click(screen.getByRole('button',{name:'Switch to Urdu'}))
    expect((await screen.findAllByText('شناختی کارڈ کی تصدیق')).length).toBeGreaterThan(0)
    expect(document.documentElement.dir).toBe('rtl')
  })
})

describe('Account and profile editing',()=>{
  it('saves profile changes, then displays persisted values on revisit',async()=>{
    window.localStorage.setItem('roziroti.session.userId','usr-cust-ayesha')
    window.history.pushState({},'', '/settings')
    render(<App/>)
    fireEvent.change(await screen.findByLabelText('Full name'),{target:{value:'Ayesha Updated'}})
    fireEvent.click(screen.getByRole('button',{name:'Save changes'}))
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    cleanup()
    render(<App/>)
    expect(await screen.findByLabelText('Full name')).toHaveValue('Ayesha Updated')
  })
  it('shows a proper coming-soon notice for additional help',async()=>{
    window.history.pushState({},'', '/contact')
    render(<App/>)
    fireEvent.click(await screen.findByRole('button',{name:/still need help/i}))
    expect(screen.getByRole('dialog')).toHaveTextContent(/next update/i)
  })
})

describe('Worker shop location editing',()=>{
  it('saves the captured location and shows it after reopening the editor',async()=>{
    const original=Object.getOwnPropertyDescriptor(navigator,'geolocation')
    Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:vi.fn(cb=>cb({coords:{latitude:28.42,longitude:70.30}}))}})
    try {
      window.localStorage.setItem('roziroti.session.userId','usr-wrk-tariq')
      window.history.pushState({},'', '/worker/profile')
      render(<App/>)
      fireEvent.click(await screen.findByRole('button',{name:'Shop location'}))
      fireEvent.change(screen.getByLabelText('Shop address (optional)'),{target:{value:'Test shop'}})
      fireEvent.click(screen.getByRole('button',{name:'Use current shop location'}))
      expect(await screen.findByText('Location pin selected')).toBeInTheDocument()
      expect(screen.getByRole('link',{name:'Check on map'})).toHaveAttribute('href','https://www.google.com/maps/search/?api=1&query=28.42%2C70.3')
      fireEvent.click(screen.getByRole('button',{name:'Save & continue'}))
      expect(await screen.findByRole('heading',{name:'Show your work.'})).toBeInTheDocument()
      cleanup()
      render(<App/>)
      fireEvent.click(await screen.findByRole('button',{name:'Shop location'}))
      expect(screen.getByLabelText('Shop address (optional)')).toHaveValue('Test shop')
      expect(screen.getByText('Location pin selected')).toBeInTheDocument()
    } finally {
      if(original)Object.defineProperty(navigator,'geolocation',original)
      else Reflect.deleteProperty(navigator,'geolocation')
    }
  })
})

describe('Pakistani mobile registration',()=>{
 it('normalizes Pakistani mobile numbers and rejects invalid numbers',()=>{
  expect(normalizePakistaniPhone('0300 1234567')).toBe('+923001234567')
  expect(normalizePakistaniPhone('+92 300-1234567')).toBe('+923001234567')
  expect(normalizePakistaniPhone('923001234567')).toBe('+923001234567')
  expect(normalizePakistaniPhone('')).toBeNull()
  expect(normalizePakistaniPhone('0511234567')).toBeNull()
  expect(normalizePakistaniPhone('+447123456789')).toBeNull()
 })
 it('requires a mobile number for customer registration',async()=>{
  window.history.pushState({},'', '/auth/sign-up')
  render(<App/>)
  fireEvent.change(await screen.findByLabelText('Full name'),{target:{value:'Test Customer'}})
  fireEvent.click(screen.getByRole('button',{name:'Continue'}))
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','1')
  fireEvent.change(screen.getByLabelText('Mobile number'),{target:{value:'123'}})
  fireEvent.click(screen.getByRole('button',{name:'Continue'}))
  expect(await screen.findByText('Enter a valid Pakistani mobile number.')).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Mobile number'),{target:{value:'03001234567'}})
  fireEvent.click(screen.getByRole('button',{name:'Continue'}))
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','2')
 })
})
