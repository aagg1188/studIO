import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export type Domanda = {
  etichetta?: string
  /** Può contenere ___ (spazio vuoto), ==evidenziato==, **grassetto** e *corsivo*. */
  testo: string
  traduzione?: string
  consegna?: string
  /** Se ci sono è una scelta multipla, altrimenti la risposta va scritta. */
  opzioni?: string[]
  risposte: string[]
  aiuto?: string
  spiegazione?: string
}
export type Scheda = { titolo: string; punti: string[] }
export type Materia = { slug: string; nome: string; descrizione: string }
export type Voce = {
  id: string
  materia: string
  argomento: string
  tipo: 'quiz' | 'presentazione'
  titolo: string
  descrizione: string
  quanti: number
}
export type Risultato = { contenuto: string; punti: number; totale: number; sbagliate: number[]; finito_il: string }

export async function caricaIndice() {
  const [materie, voci, risultati] = await Promise.all([
    supabase.from('materie').select('slug, nome, descrizione').order('ordine'),
    supabase.from('contenuti').select('id, materia, argomento, tipo, titolo, descrizione, quanti').order('ordine'),
    supabase.from('risultati').select('contenuto, punti, totale, sbagliate, finito_il').order('finito_il', { ascending: false }),
  ])
  const errore = materie.error ?? voci.error ?? risultati.error
  if (errore) throw errore
  return { materie: materie.data as Materia[], voci: voci.data as Voce[], risultati: risultati.data as Risultato[] }
}

export async function caricaContenuto(id: string) {
  const { data, error } = await supabase
    .from('contenuti')
    .select('id, materia, argomento, tipo, titolo, descrizione, quanti, dati')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data as (Voce & { dati: unknown }) | null
}

export async function salvaRisultato(r: Omit<Risultato, 'finito_il'>) {
  const { error } = await supabase.from('risultati').insert(r)
  if (error) throw error
}

/** Carica dati e tiene insieme attesa ed errore. */
export function useCarica<T>(carica: () => Promise<T>, chiave: string) {
  const [stato, setStato] = useState<{ chiave: string; dati?: T; errore?: boolean }>({ chiave })
  useEffect(() => {
    let vivo = true
    carica().then(
      (dati) => vivo && setStato({ chiave, dati }),
      () => vivo && setStato({ chiave, errore: true }),
    )
    return () => { vivo = false }
    // "chiave" dice quando ricaricare
  }, [chiave])
  return stato.chiave === chiave ? stato : { chiave }
}

/** Maiuscole, accenti, punteggiatura e spazi in più non contano. */
const semplice = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()

export const giusta = (d: Domanda, risposta: string) =>
  d.opzioni ? d.risposte.includes(risposta) : d.risposte.some((r) => semplice(r) === semplice(risposta))
