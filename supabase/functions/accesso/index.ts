// Registrazione e accesso con il solo username, e cambio password fatto da chi gestisce l'app.
// Supabase vuole un'email per ogni account: ne creiamo una finta e casuale, che resta qui.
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

async function entroIlLimite(nome: string, massimo: number) {
  const { data, error } = await admin.rpc('registra_tentativo', { nome, tipo: 'entra', massimo })
  if (error) throw error
  return data as boolean
}

async function entra(username: string, password: string) {
  if (!(await entroIlLimite(username, 10))) return { codice: 'troppi_tentativi' }
  const email = await emailDi(username)
  if (!email) return { codice: 'invalid_credentials' }
  // Client nuovo a ogni richiesta: le sessioni non si mescolano tra utenti.
  const pubblico = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, opzioni)
  const { data, error } = await pubblico.auth.signInWithPassword({ email, password })
  if (error) return { codice: error.code ?? 'errore' }
  return { sessione: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } }
}

async function registrati(username: string, password: string, ip: string) {
  if (password.length < 8) return { codice: 'weak_password' }
  const { data: preso, error: errore } = await admin.from('profiles').select('id').eq('username', username).maybeSingle()
  if (errore) throw errore
  if (preso) return { codice: 'username_preso' }
  // I due punti non sono ammessi negli username: questi nomi non si confondono con un account.
  if (!(await entroIlLimite(`registra:${ip}`, 20)) || !(await entroIlLimite('registra:', 100)))
    return { codice: 'troppi_tentativi' }
  const { error } = await admin.auth.admin.createUser({
    email: `${crypto.randomUUID()}@studio.example.com`,
    password,
    email_confirm: true,
    user_metadata: { username },
  })
  if (error) {
    console.error('registrazione', error.code)
    return { codice: error.code ?? 'errore' }
  }
  return entra(username, password)
}

/** L'id di chi chiama, solo se gestisce l'app. */
async function gestore(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '')
  if (!token) return null
  const { data } = await admin.auth.getUser(token)
  if (!data.user) return null
  const riga = await admin.from('gestori').select('utente').eq('utente', data.user.id).maybeSingle()
  if (riga.error) throw riga.error
  return riga.data ? data.user.id : null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return rispondi({ codice: 'metodo' }, 405)

  const corpo = await req.json().catch(() => null)
  const testo = (campo: string) => (typeof corpo?.[campo] === 'string' ? (corpo[campo] as string) : '')
  const azione = testo('azione')
  const password = testo('password')

  try {
    if (azione === 'entra' || azione === 'registrati') {
      const username = testo('username').trim().toLowerCase()
      if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(username) || !password) return rispondi({ codice: 'invalid_credentials' })
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? ''
      return rispondi(azione === 'entra' ? await entra(username, password) : await registrati(username, password, ip))
    }

    if (azione === 'amici' || azione === 'cambia') {
      const io = await gestore(req)
      if (!io) return rispondi({ codice: 'non_gestore' }, 403)
      if (azione === 'amici') {
        const { data, error } = await admin
          .from('profiles').select('id, username, created_at').neq('id', io).order('username')
        if (error) throw error
        return rispondi({ amici: data })
      }
      if (password.length < 8) return rispondi({ codice: 'weak_password' })
      const { error } = await admin.auth.admin.updateUserById(testo('id'), { password })
      return rispondi(error ? { codice: error.code ?? 'errore' } : { ok: true })
    }

    return rispondi({ codice: 'azione' }, 400)
  } catch (errore) {
    console.error('accesso', errore)
    return rispondi({ codice: 'errore' }, 500)
  }
})
