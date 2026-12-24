import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'

type Stato = { pronta: boolean; sessione: Session | null }
const Contesto = createContext<Stato>({ pronta: false, sessione: null })

export function ConSessione({ children }: { children: ReactNode }) {
  const [stato, setStato] = useState<Stato>({ pronta: false, sessione: null })
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sessione) => setStato({ pronta: true, sessione }))
    return () => data.subscription.unsubscribe()
  }, [])
  return <Contesto value={stato}>{children}</Contesto>
}

export const useSessione = () => useContext(Contesto)
