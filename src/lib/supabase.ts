import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error(
    'Chybí VITE_SUPABASE_URL nebo VITE_SUPABASE_PUBLISHABLE_KEY (soubor .env.local).',
  )
}
if (key.startsWith('sb_secret_') || key.includes('service_role')) {
  // Guard against pasting the secret key into the frontend by mistake.
  throw new Error('Do aplikace patří jen veřejný (publishable) klíč, ne tajný.')
}

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // We log in with a typed code, never with a link in the URL.
    detectSessionInUrl: false,
  },
})
