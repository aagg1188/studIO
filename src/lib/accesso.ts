import { supabase } from './supabase'

const MESSAGGI: Record<string, string> = {
  invalid_credentials: 'Username o password non corretti.',
  email_not_confirmed: 'Devi prima confermare la tua email: apri il link che ti abbiamo mandato.',
  troppi_tentativi: 'Troppi tentativi. Aspetta 15 minuti e riprova.',
  over_request_rate_limit: 'Troppi tentativi. Aspetta qualche minuto e riprova.',
  over_email_send_rate_limit: 'Abbiamo mandato troppe email in poco tempo. Riprova più tardi.',
  email_address_not_authorized: "L'invio delle email non è ancora attivo per questo indirizzo.",
  email_address_invalid: 'Questa email non sembra valida.',
  validation_failed: 'Questa email non sembra valida.',
  weak_password: 'Password troppo semplice: usa almeno 8 caratteri.',
  same_password: 'Scegli una password diversa da quella attuale.',
  user_already_exists: 'Esiste già un account con questa email.',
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

export async function entra(chi: string, password: string) {
  if (chi.includes('@')) {
    const { error } = await supabase.auth.signInWithPassword({ email: chi.trim(), password })
    if (error) throw new ErroreAccesso(error.code)
    return
  }
  const { sessione } = await chiama({ azione: 'entra', username: normalizza(chi), password })
  const { error } = await supabase.auth.setSession(sessione)
  if (error) throw new ErroreAccesso(error.code)
}

export async function usernameLibero(username: string) {
  const { data, error } = await supabase.rpc('username_libero', { nome: normalizza(username) })
  if (error) throw new ErroreAccesso()
  return data as boolean
}

/** Restituisce true se serve ancora confermare l'email. */
export async function registrati(username: string, email: string, password: string) {
  if (!(await usernameLibero(username))) throw new ErroreAccesso('username_preso')
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { username: normalizza(username) }, emailRedirectTo: `${location.origin}/` },
  })
  if (error) throw new ErroreAccesso(error.code)
  return !data.session
}

export async function recupera(chi: string) {
  const ritorno = `${location.origin}/nuova-password`
  if (chi.includes('@')) {
    const { error } = await supabase.auth.resetPasswordForEmail(chi.trim(), { redirectTo: ritorno })
    if (error) throw new ErroreAccesso(error.code)
    return
  }
  await chiama({ azione: 'recupera', username: normalizza(chi), ritorno })
}

export async function cambiaPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new ErroreAccesso(error.code)
}
