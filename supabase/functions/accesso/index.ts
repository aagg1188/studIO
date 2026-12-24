// Accesso e recupero password partendo dallo username.
// L'email collegata resta qui: non viene mai restituita al browser.
import { createClient } from 'npm:@supabase/supabase-js@2'

const url = Deno.env.get('SUPABASE_URL')!
const opzioni = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, opzioni)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const rispondi = (corpo: unknown, status = 200) => Response.json(corpo, { status, headers: cors })

async function emailDi(username: string) {
  const { data, error } = await admin.from('profiles').select('id').eq('username', username).maybeSingle()
  if (error) throw error
  if (!data) return null
  const utente = await admin.auth.admin.getUserById(data.id)
  if (utente.error) throw utente.error
  return utente.data.user.email ?? null
}

async function entroIlLimite(nome: string, tipo: 'entra' | 'recupera', massimo: number) {
  const { data, error } = await admin.rpc('registra_tentativo', { nome, tipo, massimo })
  if (error) throw error
  return data as boolean
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return rispondi({ codice: 'metodo' }, 405)

  const corpo = await req.json().catch(() => null)
  const username = typeof corpo?.username === 'string' ? corpo.username.trim().toLowerCase() : ''
  if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(username)) return rispondi({ codice: 'invalid_credentials' })

  // Client nuovo a ogni richiesta: le sessioni non si mescolano tra utenti.
  const pubblico = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, opzioni)

  try {
    if (corpo.azione === 'entra') {
      if (typeof corpo.password !== 'string') return rispondi({ codice: 'invalid_credentials' })
      if (!(await entroIlLimite(username, 'entra', 10))) return rispondi({ codice: 'troppi_tentativi' })
      const email = await emailDi(username)
      if (!email) return rispondi({ codice: 'invalid_credentials' })
      const { data, error } = await pubblico.auth.signInWithPassword({ email, password: corpo.password })
      if (error) return rispondi({ codice: error.code ?? 'errore' })
      return rispondi({
        sessione: { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
      })
    }

    if (corpo.azione === 'recupera') {
      if (!(await entroIlLimite(username, 'recupera', 3))) return rispondi({ codice: 'troppi_tentativi' })
      const email = await emailDi(username)
      if (email) {
        const { error } = await pubblico.auth.resetPasswordForEmail(email, {
          redirectTo: typeof corpo.ritorno === 'string' ? corpo.ritorno : undefined,
        })
        if (error) {
          console.error('recupero', error.code)
          return rispondi({ codice: error.code ?? 'errore' })
        }
      }
      return rispondi({ ok: true })
    }

    return rispondi({ codice: 'azione' }, 400)
  } catch (errore) {
    console.error('accesso', errore)
    return rispondi({ codice: 'errore' }, 500)
  }
})
