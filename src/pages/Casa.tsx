import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router'
import { sonoGestore } from '../lib/accesso'
import { caricaIndice, postoSalvato, useCarica, type Risultato, type Voce } from '../lib/contenuti'
import { useSessione } from '../lib/sessione'
import { supabase } from '../lib/supabase'

export function Cornice() {
  const { dati: gestore } = useCarica(sonoGestore, 'gestore')
  return (
    <div className="cornice">
      <header className="barra">
        <Link to="/" className="marchio"><img src="/icon.svg" alt="" width="36" height="36" />Studio</Link>
        <nav>
          <NavLink to="/" end>Materie</NavLink>
          {gestore && <NavLink to="/amici">Amici</NavLink>}
          <NavLink to="/account">Account</NavLink>
        </nav>
      </header>
      <main><Outlet /></main>
    </div>
  )
}

export function Attesa({ errore }: { errore?: boolean }) {
  if (!errore) return <p className="attesa" role="status">Apro il quaderno…</p>
  return (
    <div className="attesa" role="alert">
      <p>Non riesco a caricare i contenuti. Controlla la connessione.</p>
      <button className="secondario" onClick={() => location.reload()}>Riprova</button>
    </div>
  )
}

/** Il risultato migliore di ogni quiz. */
function migliori(risultati: Risultato[]) {
  const m = new Map<string, Risultato>()
  for (const r of risultati) {
    const prima = m.get(r.contenuto)
    if (!prima || r.punti / r.totale > prima.punti / prima.totale) m.set(r.contenuto, r)
  }
  return m
}

const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`

export function Materie() {
  const { dati, errore } = useCarica(caricaIndice, 'indice')
  if (!dati) return <Attesa errore={errore} />
  const quiz = dati.voci.filter((v) => v.tipo === 'quiz')
  const fatti = migliori(dati.risultati)
  const svolti = quiz.filter((q) => fatti.has(q.id)).length
  const piene = dati.materie.filter((m) => dati.voci.some((v) => v.materia === m.slug))
  const vuote = dati.materie.filter((m) => !piene.includes(m))
  return (
    <>
      <h1>Cosa <mark>ripassi</mark> oggi?</h1>
      <p className="sotto">
        {svolti ? `Hai già svolto ${svolti} quiz su ${quiz.length}.` : `Ci sono ${conta(quiz.length, 'quiz', 'quiz')} ad aspettarti.`}
      </p>
      <ul className="quaderni">
        {piene.map((m) => {
          const suoi = quiz.filter((q) => q.materia === m.slug)
          return (
            <li key={m.slug}>
              <Link to={`/materia/${m.slug}`} className={`quaderno m-${m.slug}`}>
                <span className="etichetta-quaderno">
                  <strong>{m.nome}</strong>
                  <span>{conta(suoi.length, 'quiz', 'quiz')}, {conta(suoi.reduce((s, q) => s + q.quanti, 0), 'domanda', 'domande')}</span>
                  <span>{suoi.filter((q) => fatti.has(q.id)).length} su {suoi.length} svolti</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {vuote.length > 0 && (
        <section className="vuote">
          <h2>Ancora da riempire</h2>
          <ul>{vuote.map((m) => <li key={m.slug} className={`m-${m.slug}`}>{m.nome}</li>)}</ul>
        </section>
      )}
    </>
  )
}

export function PaginaMateria() {
  const { slug } = useParams()
  const utente = useSessione().sessione?.user.id ?? ''
  const { dati, errore } = useCarica(caricaIndice, 'indice')
  if (!dati) return <Attesa errore={errore} />
  const materia = dati.materie.find((m) => m.slug === slug)
  if (!materia) return <p className="attesa">Questa materia non esiste. <Link to="/">Torna alle materie</Link></p>
  const fatti = migliori(dati.risultati)
  const argomenti = new Map<string, Voce[]>()
  for (const v of dati.voci.filter((v) => v.materia === slug))
    argomenti.set(v.argomento, [...(argomenti.get(v.argomento) ?? []), v])
  return (
    <div className={`m-${slug}`}>
      <Link to="/" className="indietro">Tutte le materie</Link>
      <h1><mark>{materia.nome}</mark></h1>
      {materia.descrizione && <p className="sotto">{materia.descrizione}</p>}
      {argomenti.size === 0 && <p className="attesa">Qui non c’è ancora nessun quiz.</p>}
      {[...argomenti].map(([argomento, voci]) => (
        <section key={argomento} className="argomento">
          <h2>{argomento}</h2>
          <ul>
            {voci.map((v) => {
              const r = fatti.get(v.id)
              const posto = postoSalvato(utente, v.id, v.quanti)?.posto
              return (
                <li key={v.id}>
                  <Link to={`/${v.tipo}/${v.id}`} className="voce">
                    <span>
                      <strong>{v.titolo}</strong>
                      <span className="tenue">{v.descrizione}</span>
                      {posto && <span className="continua">Continua dalla domanda {posto + 1}</span>}
                    </span>
                    <span className="voto">
                      {r ? <><b>{r.punti}/{r.totale}</b> migliore</> : <><b>{v.quanti}</b> {v.tipo === 'quiz' ? (v.quanti === 1 ? 'domanda' : 'domande') : v.quanti === 1 ? 'scheda' : 'schede'}</>}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function Account() {
  const id = useSessione().sessione?.user.id
  const [username, setUsername] = useState('')
  useEffect(() => {
    supabase.from('profiles').select('username').eq('id', id).single()
      .then(({ data }) => setUsername(data?.username ?? ''))
  }, [id])
  return (
    <>
      <h1>Il tuo <mark>account</mark></h1>
      <dl className="dati">
        <div><dt>Username</dt><dd>{username || '…'}</dd></div>
      </dl>
      <p className="azioni">
        <Link to="/nuova-password" className="secondario">Cambia password</Link>
        <button className="secondario" onClick={() => supabase.auth.signOut({ scope: 'local' })}>Esci</button>
      </p>
    </>
  )
}
