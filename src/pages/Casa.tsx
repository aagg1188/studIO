import { ArrowRight, Book, House, Lock, LogOut, Play, User, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router'
import { sonoGestore } from '../lib/accesso'
import { caricaIndice, postoSalvato, useCarica, type Risultato, type Voce } from '../lib/contenuti'
import { useSessione } from '../lib/sessione'
import { supabase } from '../lib/supabase'
import { ICONE, Riquadro, Testata } from '../lib/Testata'

export function Cornice() {
  const { dati: gestore } = useCarica(sonoGestore, 'gestore')
  const inMateria = useLocation().pathname.startsWith('/materi')
  return (
    <div className="cornice">
      <main><Outlet /></main>
      <nav className="menu">
        <div>
          <NavLink to="/" end><House aria-hidden />Home</NavLink>
          <Link to="/materie" aria-current={inMateria ? 'page' : undefined}><Book aria-hidden />Materie</Link>
          {gestore && <NavLink to="/amici"><Users aria-hidden />Amici</NavLink>}
          <NavLink to="/account"><User aria-hidden />Account</NavLink>
        </div>
      </nav>
    </div>
  )
}

export function Attesa({ errore }: { errore?: boolean }) {
  if (!errore) return <p className="attesa" role="status">Un attimo…</p>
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
const quantiArgomenti = (voci: Voce[]) =>
  conta(new Set(voci.filter((v) => v.tipo === 'quiz').map((v) => v.argomento)).size, 'argomento', 'argomenti')

/** Home e Materie sono la stessa pagina: "Materie" porta dritto all'elenco. */
export function Materie({ scorri }: { scorri?: boolean }) {
  const { dati, errore } = useCarica(caricaIndice, 'indice')
  const elenco = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!dati) return
    if (scorri) elenco.current?.scrollIntoView()
    else scrollTo(0, 0)
  }, [dati, scorri])
  if (!dati) return <Attesa errore={errore} />
  const quiz = dati.voci.filter((v) => v.tipo === 'quiz')
  return (
    <>
      <header className="apertura">
        <div>
          <h1>Studio</h1>
          <p>Quiz divisi per materia e per argomento. Tocca una materia, poi tocca un quiz per aprirlo subito.</p>
          <dl>
            <div><dt>materie attive</dt><dd>{new Set(dati.voci.map((v) => v.materia)).size}</dd></div>
            <div><dt>quiz</dt><dd>{quiz.length}</dd></div>
            <div><dt>domande</dt><dd>{quiz.reduce((s, q) => s + q.quanti, 0)}</dd></div>
          </dl>
        </div>
      </header>
      <section ref={elenco} className="elenco">
        <div className="titolo-elenco"><h2>Materie</h2><span>tocca per aprire gli argomenti</span></div>
        <ul className="materie">
          {dati.materie.map((m) => {
            const sue = dati.voci.filter((v) => v.materia === m.slug)
            const suoi = sue.filter((v) => v.tipo === 'quiz')
            const Icona = ICONE[m.slug] ?? Book
            return (
              <li key={m.slug}>
                <Link to={`/materia/${m.slug}`} className={`carta materia m-${m.slug}`}>
                  <span className="tessera"><Icona aria-hidden /></span>
                  <strong>{m.nome}</strong>
                  <small>{sue.length ? quantiArgomenti(sue) : 'Pronta per i primi quiz'}</small>
                  {sue.length ? <span className="pillola piena">{suoi.length} quiz</span> : <span className="pillola">Ancora vuota</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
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
  const sue = dati.voci.filter((v) => v.materia === slug)
  const argomenti = new Map<string, Voce[]>()
  for (const v of sue) argomenti.set(v.argomento, [...(argomenti.get(v.argomento) ?? []), v])
  const presentazioni = sue.some((v) => v.tipo === 'presentazione')
  return (
    <div className={`pagina m-${slug}`}>
      <Testata
        verso="/materie" indietro="Materie" titolo={<strong>{materia.nome}</strong>}
        sotto={sue.length ? `${quantiArgomenti(sue)} · ${sue.filter((v) => v.tipo === 'quiz').length} quiz` : 'Ancora vuota'}
      />
      <Riquadro titolo={materia.nome}>
        {materia.descrizione} {sue.length ? `Tocca un quiz${presentazioni ? ' o la presentazione' : ''} per aprirlo.` : 'Qui non c’è ancora nessun quiz.'}
      </Riquadro>
      {[...argomenti].map(([argomento, voci]) => (
        <section key={argomento} className="argomento">
          <h2>{argomento} <small>{voci[0].tipo === 'quiz' ? `${voci.length} quiz` : conta(voci.length, 'presentazione', 'presentazioni')}</small></h2>
          <ul>
            {voci.map((v) => {
              const r = fatti.get(v.id)
              const posto = postoSalvato(utente, v.id, v.quanti)?.posto
              return (
                <li key={v.id}>
                  <Link to={`/${v.tipo}/${v.id}`} className="carta voce">
                    <span className="tipo">{v.tipo}</span>
                    <strong>{v.titolo}</strong>
                    <span className="tenue">{v.descrizione}</span>
                    {posto && <span className="continua"><Play aria-hidden />Continua da dove eri · Domanda {posto + 1}</span>}
                    <span className="fondo">
                      <small>
                        {v.tipo === 'quiz' ? conta(v.quanti, 'domanda', 'domande') : conta(v.quanti, 'scheda', 'schede')}
                        {r && <span className="voto"> · migliore {r.punti}/{r.totale}</span>}
                      </small>
                      <span className="pillola piena">{posto ? 'Continua' : 'Apri'}<ArrowRight aria-hidden /></span>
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
    <div className="pagina">
      <Riquadro titolo="Account">Qui trovi lo username con cui sei nell’app.</Riquadro>
      <dl className="carta dati">
        <div><span className="tessera"><User aria-hidden /></span><dt>Username</dt><dd>{username || '…'}</dd></div>
        <div>
          <span className="tessera"><Lock aria-hidden /></span><dt>Password</dt><dd>••••••••</dd>
          <Link to="/nuova-password" className="pillola">Cambia</Link>
        </div>
      </dl>
      <p className="nota"><Lock aria-hidden />La password non si può vedere, nemmeno da qui: se la dimentichi, chiedine una nuova a chi ti ha invitato.</p>
      <p className="nota"><Book aria-hidden />I risultati ti seguono su ogni dispositivo. Un quiz lasciato a metà riprende solo su questo.</p>
      <button className="esci" onClick={() => supabase.auth.signOut({ scope: 'local' })}><LogOut aria-hidden />Esci</button>
    </div>
  )
}
