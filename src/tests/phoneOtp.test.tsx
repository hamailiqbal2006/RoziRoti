import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhoneOtp } from '../components/auth/PhoneOtp'
import { setAppLanguage } from '../i18n'

const {send,verify}=vi.hoisted(()=>({send:vi.fn(),verify:vi.fn()}))
vi.mock('../lib/supabase',()=>({getSupabaseClient:()=>({auth:{signInWithOtp:send,verifyOtp:verify}})}))
beforeEach(async()=>{await setAppLanguage('en');send.mockReset();verify.mockReset();send.mockResolvedValue({error:null});verify.mockResolvedValue({data:{session:{}},error:null})})
afterEach(cleanup)
describe('Phone OTP (mocked provider, not live SMS)',()=>{
 it('does not create unknown accounts during sign-in and only succeeds after verification',async()=>{
  const done=vi.fn()
  render(<PhoneOtp onVerified={done}/>)
  fireEvent.change(screen.getByLabelText('Mobile number'),{target:{value:'0300 1234567'}})
  fireEvent.click(screen.getByRole('button',{name:'Send code'}))
  await screen.findByLabelText('Verification code')
  expect(send).toHaveBeenCalledWith({phone:'+923001234567',options:{shouldCreateUser:false}})
  expect(done).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Verification code'),{target:{value:'123456'}})
  fireEvent.click(screen.getByRole('button',{name:'Verify code'}))
  await waitFor(()=>expect(done).toHaveBeenCalledTimes(1))
 })
 it('phone-only registration sends profile metadata and rejects an invalid code',async()=>{
  const done=vi.fn()
  verify.mockResolvedValue({data:{session:null},error:new Error('Invalid OTP')})
  render(<PhoneOtp initialPhone="03001234567" signupData={{role:'worker',full_name:'Test Worker'}} onVerified={done}/>)
  fireEvent.click(screen.getByRole('button',{name:'Send code'}))
  await screen.findByLabelText('Verification code')
  expect(send).toHaveBeenCalledWith({phone:'+923001234567',options:{shouldCreateUser:true,data:{role:'worker',full_name:'Test Worker',phone:'+923001234567'}}})
  fireEvent.change(screen.getByLabelText('Verification code'),{target:{value:'123456'}})
  fireEvent.click(screen.getByRole('button',{name:'Verify code'}))
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired code')
  expect(done).not.toHaveBeenCalled()
 })
})
