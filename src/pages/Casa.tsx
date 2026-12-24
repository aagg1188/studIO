import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function Casa({ sessione }: { sessione: Session }) {
  const [username, setUsername] = useState('')
  useEffect(() => {
    supabase
      .from('profiles')
      .select('username')
      .eq('id', sessione.user.id)
      .single()
      .then(({ data }) => setUsername(data?.username ?? ''))
  }, [sessione.user.id])

  return (
    <main className="casa">
      <header>
        <div className="marchio">
          <img src="/icon.svg" alt="" width="36" height="36" />
          Studio
        </div>
        <button className="secondario" onClick={() => supabase.auth.signOut({ scope: 'local' })}>Esci</button>
      </header>
      <h1>Ciao{username && <> <mark>{username}</mark></>}</h1>
    </main>
  )
}
