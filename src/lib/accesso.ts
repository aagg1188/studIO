import { supabase } from './supabase'

const MESSAGGI: Record<string, string> = {
  invalid_credentials: 'Username o password non corretti.',
  troppi_tentativi: 'Troppi tentativi. Aspetta 15 minuti e riprova.',
  over_request_rate_limit: 'Troppi tentativi. Aspetta qualche minuto e riprova.',
  weak_password: 'Password troppo semplice: usa almeno 8 caratteri.',
  same_password: 'Scegli una password diversa da quella attuale.',
  username_preso: 'Questo username è già preso: provane un altro.',
}

export class ErroreAccesso extends Error {
  constructor(public codice = 'errore') {
    super(MESSAGGI[codice] ?? 'Qualcosa non ha funzionato. Riprova tra poco.')
  }
}

export const USERNAME = /^[a-z0-9][a-z0-9_.]{2,19}$/
export const normalizza = (username: string) => username.trim().toLowerCase()

async function chiama(corpo: Record<string, string>) {
  const { data, error } = await supabase.functions.invoke('accesso', { body: corpo })
  if (error) throw new ErroreAccesso()
  if (data.codice) throw new ErroreAccesso(data.codice)
  return data
}

async function apriSessione(azione: 'entra' | 'registrati', username: string, password: string) {
  const { sessione } = await chiama({ azione, username: normalizza(username), password })
  const { error } = await supabase.auth.setSession(sessione)
  if (error) throw new ErroreAccesso(error.code)
}

export const entra = (username: string, password: string) => apriSessione('entra', username, password)
export const registrati = (username: string, password: string) => apriSessione('registrati', username, password)

export async function cambiaPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new ErroreAccesso(error.code)
}

export type Amico = { id: string; username: string; created_at: string }

/** Solo per chi gestisce l'app: lo controlla anche la funzione sul server. */
export const amici = async () => (await chiama({ azione: 'amici' })).amici as Amico[]
export const cambiaPasswordDi = async (id: string, password: string) => {
  await chiama({ azione: 'cambia', id, password })
}

export async function sonoGestore() {
  const { data } = await supabase.from('gestori').select('utente').maybeSingle()
  return Boolean(data)
}
