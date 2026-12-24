import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { cambiaPassword, entra, ErroreAccesso, normalizza, registrati, USERNAME } from '../lib/accesso'
import { Riquadro } from '../lib/Testata'

function Foglio({ titolo, sotto, children }: { titolo: string; sotto: string; children?: ReactNode }) {
  return (
    <main className="copertina">
      <div className="marchio">
        <img src="/icon.svg" alt="" width="36" height="36" />
        Studio
      </div>
      <Riquadro titolo={titolo}>{sotto}</Riquadro>
      <section className="carta modulo">{children}</section>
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

export function CampoPassword(props: CampoProps) {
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
export function useInvio(azione: (dati: Record<string, string>) => Promise<void>) {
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

export const Errore = ({ testo }: { testo: string }) => (
  <div role="alert">{testo && <p className="errore">{testo}</p>}</div>
)

const campoUsername = { etichetta: 'Username', name: 'username', autoComplete: 'username', autoCapitalize: 'none', spellCheck: false, autoFocus: true }

export function Entra() {
  const { onSubmit, attesa, errore } = useInvio((d) => entra(d.username, d.password))
  return (
    <Foglio titolo="Log in" sotto="Entra con il tuo username.">
      <form onSubmit={onSubmit}>
        <Campo {...campoUsername} />
        <CampoPassword etichetta="Password" name="password" autoComplete="current-password" />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Entra'}</button>
      </form>
      <p className="piede"><Link to="/registrati">Crea un account</Link></p>
      <p className="sotto">Password dimenticata? Chiedine una nuova a chi ti ha invitato.</p>
    </Foglio>
  )
}

export function Registrati() {
  const { onSubmit, attesa, errore } = useInvio((d) => registrati(d.username, d.password))
  return (
    <Foglio titolo="Crea account" sotto="Bastano uno username e una password.">
      <form onSubmit={onSubmit}>
        <Campo
          {...campoUsername}
          aiuto="Da 3 a 20 caratteri: lettere, numeri, punto e trattino basso."
          onChange={(e) =>
            e.target.setCustomValidity(
              USERNAME.test(normalizza(e.target.value)) ? '' : 'Usa da 3 a 20 caratteri: lettere, numeri, punto e trattino basso.',
            )
          }
        />
        <CampoPassword etichetta="Password" name="password" autoComplete="new-password" minLength={8} aiuto="Almeno 8 caratteri." />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Crea account'}</button>
      </form>
      <p className="piede"><Link to="/entra">Ho già un account</Link></p>
    </Foglio>
  )
}

export function NuovaPassword() {
  const vai = useNavigate()
  const { onSubmit, attesa, errore } = useInvio(async (d) => {
    await cambiaPassword(d.password)
    vai('/', { replace: true })
  })
  return (
    <Foglio titolo="Nuova password" sotto="La userai dal prossimo accesso.">
      <form onSubmit={onSubmit}>
        <CampoPassword etichetta="Nuova password" name="password" autoComplete="new-password" minLength={8} aiuto="Almeno 8 caratteri." autoFocus />
        <Errore testo={errore} />
        <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Salva password'}</button>
      </form>
      <p className="piede"><Link to="/account">Torna all’account</Link></p>
    </Foglio>
  )
}
