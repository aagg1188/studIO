import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chiave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const configurato = Boolean(url && chiave)
export const supabase = createClient(url || 'http://localhost', chiave || 'mancante')
