import { User } from 'lucide-react'
import { useState } from 'react'
import { amici, cambiaPasswordDi, type Amico } from '../lib/accesso'
import { useCarica } from '../lib/contenuti'
import { Riquadro } from '../lib/Testata'
import { CampoPassword, Errore, useInvio } from './Accesso'
import { Attesa } from './Casa'

export function Amici() {
  const { dati, errore } = useCarica(amici, 'amici')
  const [aperto, setAperto] = useState('')
  if (!dati) return <Attesa errore={errore} />
  return (
    <div className="pagina">
      <Riquadro titolo="Amici">
        {dati.length
          ? 'Se qualcuno dimentica la password, scegline una nuova qui e mandagliela.'
          : 'Non si è ancora registrato nessuno. Manda ai tuoi amici l’indirizzo dell’app.'}
      </Riquadro>
      {dati.length > 0 && <ul className="carta amici">
        {dati.map((a) => (
          <li key={a.id}>
            <Riga amico={a} aperta={aperto === a.id} onApri={() => setAperto(aperto === a.id ? '' : a.id)} />
          </li>
        ))}
      </ul>}
    </div>
  )
}

function Riga({ amico, aperta, onApri }: { amico: Amico; aperta: boolean; onApri: () => void }) {
  const [cambiata, setCambiata] = useState(false)
  const { onSubmit, attesa, errore } = useInvio(async (d) => {
    await cambiaPasswordDi(amico.id, d.password)
    setCambiata(true)
    onApri()
  })
  return (
    <>
      <div className="amico">
        <span className="tessera"><User aria-hidden /></span>
        <span>
          <strong>{amico.username}</strong>
          <span className="tenue">Account creato il {new Date(amico.created_at).toLocaleDateString('it-IT')}</span>
        </span>
        <button className="secondario" aria-expanded={aperta} onClick={() => { setCambiata(false); onApri() }}>
          {aperta ? 'Annulla' : 'Cambia password'}
        </button>
      </div>
      <div role="status">{cambiata && <p className="fatto">Password cambiata. Ricordati di mandarla a {amico.username}.</p>}</div>
      {aperta && (
        <form onSubmit={onSubmit}>
          <CampoPassword etichetta={`Nuova password per ${amico.username}`} name="password" autoComplete="off" minLength={8} aiuto="Almeno 8 caratteri." autoFocus />
          <Errore testo={errore} />
          <button className="principale" disabled={attesa}>{attesa ? 'Un attimo…' : 'Salva password'}</button>
        </form>
      )}
    </>
  )
}
