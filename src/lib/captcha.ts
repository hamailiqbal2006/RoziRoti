import {isSupabaseConfigured} from './supabase'

// The Turnstile site key is public. Its secret stays in Supabase Auth.
// Only activate the production widget on its registered hostname.
const productionKey = typeof window !== 'undefined' && window.location.hostname === 'roziroti.pages.dev' ? '0x4AAAAAAG45qx3a9zZMjyYi' : ''
export const captchaSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || productionKey
export const captchaEnabled = import.meta.env.MODE !== 'test' && Boolean(captchaSiteKey) && isSupabaseConfigured
