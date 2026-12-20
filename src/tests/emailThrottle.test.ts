import {describe,it,expect} from 'vitest'
import {remainingEmailWait,formatWait} from '../lib/emailThrottle'
describe('email throttle',()=>{
 const now=10_000_000
 it('enforces two minutes',()=>{expect(remainingEmailWait([now],now)).toBe(120);expect(remainingEmailWait([now],now+120_000)).toBe(0)})
 it('enforces a rolling hourly quota',()=>{expect(remainingEmailWait([now-300_000,now-180_000,now-120_000],now)).toBe(3300)})
 it('ignores expired and invalid attempts',()=>{expect(remainingEmailWait([NaN,now+100,now-3_600_000],now)).toBe(0)})
 it('formats countdown',()=>expect(formatWait(125)).toBe('2:05'))
})
