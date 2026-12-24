import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { cambiaPassword, entra, ErroreAccesso, normalizza, recupera, registrati, USERNAME } from '../lib/accesso'
import { useSessione } from '../lib/sessione'

function Foglio({ titolo, sotto, children }: { titolo: ReactNode; sotto: ReactNode; children?: ReactNode }) {
  return (
    <main className="copertina">
      <div className="marchio">
        <img src="/icon.svg" alt="" width="36" height="36" />
        Studio
      </div>
      <section className="foglio">
        <h1>{titolo}</h1>
        <p className="sotto">{sotto}</p>
        {children}
      </section>
    </main>
  )
}

type CampoProps = ComponentProps<'input'> & { etichetta: string; aiuto?: string }

function Campo({ etichetta, aiuto, ...input }: CampoProps) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{etichetta}</label>
      <input id={id} required aria-describedby={aiuto ? `${id}-aiuto` : undefined} {...input} />
      {aiuto && <small id={`${id}-aiuto`}>{aiuto}</small>}
    </div>
  )
}

function CampoPassword(props: CampoProps) {
  const [visibile, setVisibile] = useState(false)
  return (
    <div className="con-occhio">
      <Campo {...props} type={visibile ? 'text' : 'password'} />
      <button type="button" className="occhio" aria-pressed={visibile} onClick={() => setVisibile(!visibile)}>
        {visibile ? 'Nascondi' : 'Mostra'}
      </button>
    </div>
  )
}

/** Gestisce invio, attesa ed errore di un modulo. */
function useInvio(azione: (dati: Record<string, string>) => Promise<void>) {
  const [errore, setErrore] = useState('')
  const [attesa, setAttesa] = useState(false)
  async function onSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dati = Object.fromEntries(new FormData(evento.currentTarget)) as Record<string, string>
    setErrore('')
    setAttesa(true)
    try {
      await azione(dati)
    } catch (e) {
      setErrore(e instanceof ErroreAccesso ? e.message : new ErroreAccesso().message)
    } finally {
      setAttesa(false)
    }
  }
  return { onSubmit, attesa, errore }
}

const Errore = ({ testo }: { testo: string }) => (
  <div role="alert">{testo && <p className="errore">{testo}</p>}</div>
)

export function Entra() {
  const { onSubmit, attesa, errore } = useInvio((d) => entra(d.chi, d.password))
  return (
    <Foglio titolo={<>Si torna <mark>a studiare</mark></>} sotto="Entra con il tuo username o la tua email.">
      <form onSubmit={onSubmit}>
        <Campo etichetta="Username o email" name="chi" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
        <CampoPassword etichetta="Password" name="password" autoComplete="current-password" />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Entra'}</button>
      </form>
      <p className="piede">
        <Link to="/recupera">Password dimenticata?</Link>
        <Link to="/registrati">Crea un account</Link>
      </p>
    </Foglio>
  )
}

export function Registrati() {
  const [inviataA, setInviataA] = useState('')
  const { onSubmit, attesa, errore } = useInvio(async (d) => {
    if (await registrati(d.username, d.email, d.password)) setInviataA(d.email)
  })
  if (inviataA)
    return (
      <Foglio
        titolo={<>Controlla <mark>la posta</mark></>}
        sotto={<>Abbiamo scritto a <strong>{inviataA}</strong>. Apri il link nell’email per attivare l’account. Se hai già un account con questa email, entra con quello.</>}
      >
        <p className="piede"><Link to="/entra">Torna all’accesso</Link></p>
      </Foglio>
    )
  return (
    <Foglio titolo={<>Crea il <mark>tuo account</mark></>} sotto="Bastano uno username, un’email e una password.">
      <form onSubmit={onSubmit}>
        <Campo
          etichetta="Username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
          aiuto="Da 3 a 20 caratteri: lettere, numeri, punto e trattino basso."
          onChange={(e) =>
            e.target.setCustomValidity(
              USERNAME.test(normalizza(e.target.value)) ? '' : 'Usa da 3 a 20 caratteri: lettere, numeri, punto e trattino basso.',
            )
          }
          autoFocus
        />
        <Campo etichetta="Email" name="email" type="email" autoComplete="email" aiuto="Serve solo per confermare l’account e recuperare la password." />
        <CampoPassword etichetta="Password" name="password" autoComplete="new-password" minLength={8} aiuto="Almeno 8 caratteri." />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Crea account'}</button>
      </form>
      <p className="piede"><Link to="/entra">Ho già un account</Link></p>
    </Foglio>
  )
}

export function Recupera() {
  const [inviata, setInviata] = useState(false)
  const { onSubmit, attesa, errore } = useInvio(async (d) => {
    await recupera(d.chi)
    setInviata(true)
  })
  if (inviata)
    return (
      <Foglio
        titolo={<>Controlla <mark>la posta</mark></>}
        sotto="Se l’account esiste, riceverai un’email con il link per scegliere una nuova password."
      >
        <p className="piede"><Link to="/entra">Torna all’accesso</Link></p>
      </Foglio>
    )
  return (
    <Foglio titolo={<>Recupera <mark>la password</mark></>} sotto="Ti mandiamo un link all’email del tuo account.">
      <form onSubmit={onSubmit}>
        <Campo etichetta="Username o email" name="chi" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Mandami il link'}</button>
      </form>
      <p className="piede"><Link to="/entra">Torna all’accesso</Link></p>
    </Foglio>
  )
}

export function NuovaPassword() {
  const { sessione } = useSessione()
  const vai = useNavigate()
  const { onSubmit, attesa, errore } = useInvio(async (d) => {
    await cambiaPassword(d.password)
    vai('/', { replace: true })
  })
  if (!sessione)
    return (
      <Foglio titolo={<>Link <mark>scaduto</mark></>} sotto="Questo link non è più valido o è già stato usato.">
        <p className="piede"><Link to="/recupera">Chiedine uno nuovo</Link></p>
      </Foglio>
    )
  return (
    <Foglio titolo={<>Scegli una <mark>nuova password</mark></>} sotto="La userai dal prossimo accesso.">
      <form onSubmit={onSubmit}>
        <CampoPassword etichetta="Nuova password" name="password" autoComplete="new-password" minLength={8} aiuto="Almeno 8 caratteri." autoFocus />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Salva password'}</button>
      </form>
    </Foglio>
  )
}
