import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// This is the dedicated Rozi Roti project's browser-safe public configuration.
// The publishable key is intentionally public; permissions are enforced by RLS and RPC checks.
const defaultUrl = 'https://tltdkmiclolowwxfesyz.supabase.co'
const defaultPublishableKey = 'sb_publishable_fdKPAWlX92FiQSGk8JOQoQ_Y319s54F'
const demoRequested = import.meta.env.MODE === 'test' || import.meta.env.VITE_ROZIROTI_DEMO === '1'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || defaultUrl
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || defaultPublishableKey

export const isSupabaseConfigured =
  !demoRequested &&
  Boolean(supabaseUrl) &&
  Boolean(supabasePublishableKey) &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabasePublishableKey.includes('your-supabase-publishable-key')

// Enable only after a real SMS provider and OTP delivery have been tested.
export const isPhoneAuthEnabled = isSupabaseConfigured && import.meta.env.VITE_PHONE_AUTH === '1'

let clientInstance: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase environment variables are not configured. Running in Demo Mode.',
    )
  }

  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }

  return clientInstance
}

