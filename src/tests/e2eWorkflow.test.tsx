import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../app/App'
import { setAppLanguage } from '../i18n'
import { resetDemoState } from '../services/demoStore'

beforeEach(async () => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  resetDemoState()
  await setAppLanguage('en')
  Element.prototype.scrollIntoView = () => {}
})

afterEach(() => {
  cleanup()
})

describe('End-to-End Customer -> Worker -> Chat -> Review -> Admin Workflow', () => {
  it('runs opening skip, category filter, request, quotation, acceptance, chat, completion, review, and admin verification', async () => {
    // 1. Fresh visit to `/` triggers Signature Opening Animation
    window.history.pushState({}, '', '/')
    render(<App />)

    const skipBtn = await screen.findByRole('button', { name: /Skip intro/i })
    fireEvent.click(skipBtn)

    expect(await screen.findByText('Good people.')).toBeInTheDocument()
    expect(screen.getByText('Explore by service.')).toBeInTheDocument()
    expect(screen.getByText('People near you.')).toBeInTheDocument()

    // 2. Filter by Electrical on homepage and request Tariq Mahmood
    fireEvent.click(screen.getByRole('button', { name: 'Electrical' }))
    expect(screen.getByText('Tariq Mahmood')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('link', { name: /View profile/i })[0])
    expect(await screen.findByRole('heading', { name: 'Tariq Mahmood' })).toBeInTheDocument()

    // 3. Guest clicks Request service -> redirected to Sign in -> signs in as Customer -> returns to /request/new
    fireEvent.click(screen.getByRole('button', { name: /Request service/i }))
    expect(await screen.findByText(/Welcome back\./i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Ayesha Khan/i }))
    expect(await screen.findByRole('heading', { name: /Describe your job\./i })).toBeInTheDocument()

    // 4. Customer submits service request
    fireEvent.change(screen.getByLabelText(/Job summary title/i), {
      target: { value: 'Main UPS changeover fault' },
    })
    fireEvent.change(screen.getByLabelText(/Work description/i), {
      target: { value: 'Breaker trips immediately when load shifts to inverter.' },
    })
    fireEvent.change(screen.getByLabelText(/Service address/i), {
      target: { value: 'House 22-B, Lane 6, DHA Phase 6' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send service request/i }))

    expect(await screen.findByRole('heading', { name: 'Main UPS changeover fault' })).toBeInTheDocument()
    expect(screen.getAllByText('Requested').length).toBeGreaterThan(0)

    // 5. Sign out as Customer, sign in as Worker (Tariq Mahmood)
    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }))
    expect(await screen.findByText('Good people.')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('link', { name: /Sign in/i })[0])
    fireEvent.click(screen.getByRole('button', { name: /Tariq Mahmood/i }))

    expect(await screen.findByRole('heading', { name: 'Tariq Mahmood' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: /Review & send quotation/i }))

    expect(await screen.findByRole('heading', { name: 'Main UPS changeover fault' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Amount \(PKR\)/i), { target: { value: '1850' } })
    fireEvent.change(screen.getByLabelText(/Estimated duration/i), { target: { value: '90 mins' } })
    fireEvent.change(screen.getByLabelText(/Scope & parts note/i), {
      target: { value: 'Includes breaker test and terminal tightening.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send quotation/i }))

    expect((await screen.findAllByText('Quoted')).length).toBeGreaterThan(0)
    expect(screen.getByText('PKR 1,850')).toBeInTheDocument()

    // 6. Customer signs back in and accepts quotation
    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }))
    fireEvent.click((await screen.findAllByRole('link', { name: /Sign in/i }))[0])
    fireEvent.click(screen.getByRole('button', { name: /Ayesha Khan/i }))

    expect(await screen.findByRole('heading', { name: 'Ayesha Khan' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Review quotations/i }))
    fireEvent.click(screen.getByRole('link', { name: /Open booking/i }))

    fireEvent.click(await screen.findByRole('button', { name: /Accept & confirm booking/i }))
    expect((await screen.findAllByText('Confirmed')).length).toBeGreaterThan(0)

    // 7. Customer opens conversation and sends message
    fireEvent.click(screen.getByRole('button', { name: /Open conversation/i }))
    expect(await screen.findByRole('heading', { name: 'Messages' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Write a message/i), {
      target: { value: 'Please ring the gate bell on arrival.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send/i }))
    expect(
      (await screen.findAllByText('Please ring the gate bell on arrival.')).length,
    ).toBeGreaterThan(0)

    // 8. Worker marks In progress -> Completed
    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }))
    fireEvent.click((await screen.findAllByRole('link', { name: /Sign in/i }))[0])
    fireEvent.click(screen.getByRole('button', { name: /Tariq Mahmood/i }))
    await screen.findByRole('heading', { name: 'Tariq Mahmood' })

    fireEvent.click(screen.getByRole('button', { name: /^Jobs \(/i }))
    fireEvent.click(await screen.findByRole('link', { name: /Open booking/i }))

    fireEvent.click(await screen.findByRole('button', { name: /Mark as In Progress/i }))
    expect((await screen.findAllByText('In progress')).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /Mark Booking Completed/i }))
    expect((await screen.findAllByText('Completed')).length).toBeGreaterThan(0)

    // 9. Customer submits completed-job review
    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }))
    fireEvent.click((await screen.findAllByRole('link', { name: /Sign in/i }))[0])
    fireEvent.click(screen.getByRole('button', { name: /Ayesha Khan/i }))
    await screen.findByRole('heading', { name: 'Ayesha Khan' })

    fireEvent.click(screen.getByRole('link', { name: /Write review/i }))
    fireEvent.change(await screen.findByLabelText(/Your feedback/i), {
      target: { value: 'Clean breaker repair and clear communication.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Submit review/i }))
    expect(await screen.findByText(/Review recorded/i)).toBeInTheDocument()

    // 10. Admin signs in and approves Tariq Mahmood verification
    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }))
    fireEvent.click((await screen.findAllByRole('link', { name: /Sign in/i }))[0])
    fireEvent.click(screen.getByRole('button', { name: /Rozi Roti Moderator/i }))

    expect(await screen.findByRole('heading', { name: /Platform Moderation/i })).toBeInTheDocument()
    const approveButtons = screen.getAllByRole('button', { name: /Approve verified/i })
    fireEvent.click(approveButtons[0])

    await waitFor(() => {
      expect(screen.getAllByText(/VERIFIED/i).length).toBeGreaterThan(0)
    })
  })
})
