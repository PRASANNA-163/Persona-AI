import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
export const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

// null => demo mode (no real login)
export const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
export const DEMO = !supabase
