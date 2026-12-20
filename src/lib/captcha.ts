import {isSupabaseConfigured} from './supabase'

export const captchaEnabled = import.meta.env.MODE !== 'test' && Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()) && isSupabaseConfigured
