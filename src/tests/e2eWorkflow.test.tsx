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
  it('runs opening skip, category filter, request, discussion, approval, completion, review, and admin verification', async () => {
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
    expect(await screen.findByRole('heading', { name: /Start a conversation\./i })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/What do you need help with/i), {target:{value:'Please repair four ceiling fans today.'}})
    fireEvent.change(screen.getByLabelText(/Custom location/i),{target:{value:"House 1, Garden Road"}})
    fireEvent.click(screen.getByRole('button',{name:/Send work request/i}))
    expect(await screen.findByText(/Waiting for the worker to accept/)).toBeInTheDocument()
    expect(screen.queryByRole('button',{name:/Approve & start work/i})).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button',{name:/Sign out/i}))
    fireEvent.click((await screen.findAllByRole('link',{name:/Sign in/i}))[0])
    fireEvent.click(screen.getByRole('button',{name:/Tariq Mahmood/i}))
    await screen.findByRole('heading',{name:'Tariq Mahmood'})
    fireEvent.click(screen.getAllByRole('link',{name:/View request & chat/i})[0])
    fireEvent.click(await screen.findByRole('link',{name:/Open conversation/i}))
    fireEvent.click(await screen.findByRole('button',{name:/Accept & chat/i}))
    expect(await screen.findByLabelText(/Write a message/i)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/Write a message/i),{target:{value:'I can help today. Let us discuss the price.'}})
    fireEvent.click(screen.getByRole('button',{name:/^Send$/i}))
    expect((await screen.findAllByText('I can help today. Let us discuss the price.')).length).toBeGreaterThan(0)
    expect(await screen.findByRole('button',{name:/^Start work$/i})).toBeEnabled()
    expect(screen.queryByRole('button',{name:/Send work agreement/i})).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button',{name:/^Start work$/i}))
    expect(await screen.findByRole('dialog',{name:'Ready to start?'})).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:'Go back'}))
    fireEvent.click(screen.getByRole('button',{name:'Start work'}))
    fireEvent.click(await screen.findByRole('button',{name:'Start work now'}))
    fireEvent.click(await screen.findByRole('button',{name:/^Work done$/i}))
    fireEvent.click(await screen.findByRole('button',{name:'Confirm work done'}))
    await waitFor(()=>expect(screen.getAllByText('Completed').length).toBeGreaterThan(0))

    fireEvent.click(screen.getByRole('button',{name:/Sign out/i}))
    fireEvent.click((await screen.findAllByRole('link',{name:/Sign in/i}))[0])
    fireEvent.click(screen.getByRole('button',{name:/Ayesha Khan/i}))
    await screen.findByRole('heading',{name:'Ayesha Khan'})
    expect(await screen.findByRole('dialog',{name:'How was the work?'})).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Submit review'})).toBeDisabled()
    fireEvent.click(await screen.findByRole('button',{name:'5 stars'}))
    fireEvent.click(screen.getByRole('button',{name:/Submit review/i}))
    await waitFor(()=>expect(screen.queryByRole('dialog',{name:'How was the work?'})).not.toBeInTheDocument())
    expect(screen.queryByRole('link',{name:/Write review/i})).not.toBeInTheDocument()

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

