import { Check, Lightbulb, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { caricaContenuto, giusta, postoSalvato, salvaPosto, salvaRisultato, useCarica, type Domanda, type Scheda, type Voce } from '../lib/contenuti'
import { Testo } from '../lib/Testo'
import { useSessione } from '../lib/sessione'
import { Testata } from '../lib/Testata'
import { Attesa } from './Casa'

export function Contenuto({ tipo }: { tipo: Voce['tipo'] }) {
  const { id = '' } = useParams()
  const { dati, errore } = useCarica(() => caricaContenuto(id), id)
  if (dati === undefined) return <Attesa errore={errore} />
  if (!dati || dati.tipo !== tipo) return <p className="attesa">Questa pagina non c’è. <Link to="/">Torna alle materie</Link></p>
  return (
    <main className={`m-${dati.materia} pagina contenuto`}>
      <Testata
        verso={`/materia/${dati.materia}`} indietro={dati.materie.nome} titolo={<h1>{dati.titolo}</h1>}
        sotto={`${dati.materie.nome} · ${dati.quanti} ${tipo === 'quiz' ? 'domande' : 'schede'}`}
      />
      {tipo === 'quiz' ? <Quiz id={dati.id} domande={dati.dati as Domanda[]} /> : <Presentazione schede={dati.dati as Scheda[]} />}
    </main>
  )
}

function Presentazione({ schede }: { schede: Scheda[] }) {
  return schede.map((s) => (
    <section key={s.titolo} className="carta scheda">
      <h2>{s.titolo}</h2>
      {s.punti.length === 1
        ? <p><Testo>{s.punti[0]}</Testo></p>
        : <ul>{s.punti.map((p) => <li key={p}><Testo>{p}</Testo></li>)}</ul>}
    </section>
  ))
}

function Quiz({ id, domande }: { id: string; domande: Domanda[] }) {
  const [giro, setGiro] = useState(() => domande.map((_, i) => i))
  const utente = useSessione().sessione?.user.id ?? ''
  const [ripreso] = useState(() => postoSalvato(utente, id, domande.length))
  const [posto, setPosto] = useState(ripreso?.posto ?? 0)
  const [sbagliate, setSbagliate] = useState(ripreso?.sbagliate ?? [])
  const [nonSalvato, setNonSalvato] = useState(false)
  const intero = giro.length === domande.length
  const finito = posto >= giro.length

  function ricomincia(indici: number[]) {
    salvaPosto(utente, id, null)
    setGiro(indici)
    setPosto(0)
    setSbagliate([])
    setNonSalvato(false)
  }

  function avanti(corretta: boolean) {
    const errori = corretta ? sbagliate : [...sbagliate, giro[posto]]
    setSbagliate(errori)
    setPosto(posto + 1)
    // Il ripasso dei soli errori non conta come risultato e non va ripreso.
    if (!intero) return
    const ultima = posto + 1 === giro.length
    salvaPosto(utente, id, ultima ? null : { posto: posto + 1, sbagliate: errori })
    if (ultima)
      salvaRisultato({ contenuto: id, punti: giro.length - errori.length, totale: giro.length, sbagliate: errori })
        .catch(() => setNonSalvato(true))
  }

  if (finito) {
    const punti = giro.length - sbagliate.length
    return (
      <section className="carta fine">
        <p className="punteggio"><b>{punti}</b> su {giro.length}</p>
        <p className="sotto">
          {sbagliate.length === 0
            ? 'Tutte giuste.'
            : sbagliate.length === 1
              ? 'Una domanda da rivedere: rifalla subito, finché ce l’hai in mente.'
              : `${sbagliate.length} domande da rivedere: rifalle subito, finché le hai in mente.`}
        </p>
        {nonSalvato && <p className="errore" role="alert">Non sono riuscito a salvare il risultato: controlla la connessione.</p>}
        {sbagliate.length > 0 && (
          <ol className="da-rivedere">
            {sbagliate.map((i) => (
              <li key={i}><Testo>{domande[i].testo}</Testo> <strong>{domande[i].risposte[0]}</strong></li>
            ))}
          </ol>
        )}
        <p className="azioni">
          {sbagliate.length > 0 && <button className="principale" onClick={() => ricomincia(sbagliate)}>Ripassa gli errori</button>}
          <button className="secondario" onClick={() => ricomincia(domande.map((_, i) => i))}>Rifai tutto</button>
        </p>
      </section>
    )
  }

  return (
    <>
      <div className="avanzamento">
        <span>Domanda {posto + 1} di {giro.length}</span>
        <b>Punti: {posto - sbagliate.length}</b>
        <progress value={posto} max={giro.length} aria-label="Avanzamento" />
      </div>
      {intero && (posto > 0 || ripreso) && (
        <div className="sopra-domanda">
          {ripreso && posto === ripreso.posto && <span className="pillola oro">Continua da dove eri</span>}
          {posto > 0 && <button className="pillola" onClick={() => ricomincia(giro)}>Ricomincia</button>}
        </div>
      )}
      <Prova key={`${posto}-${giro[posto]}`} numero={posto + 1} ultima={posto + 1 === giro.length} domanda={domande[giro[posto]]} onAvanti={avanti} />
    </>
  )
}

function Prova({ domanda: d, numero, ultima, onAvanti }: { domanda: Domanda; numero: number; ultima: boolean; onAvanti: (corretta: boolean) => void }) {
  const [scelta, setScelta] = useState('')
  const [tentativi, setTentativi] = useState(0)
  const [aiuto, setAiuto] = useState(false)
  const [esito, setEsito] = useState<'giusta' | 'sbagliata' | null>(null)
  const prossima = useRef<HTMLButtonElement>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => { if (esito) prossima.current?.focus() }, [esito])
  useEffect(() => { campo.current?.focus() }, [])

  function controlla(evento: FormEvent) {
    evento.preventDefault()
    if (giusta(d, scelta)) setEsito('giusta')
    // Chi scrive la risposta ha un secondo tentativo.
    else if (!d.opzioni && tentativi === 0) {
      setTentativi(1)
      campo.current?.select()
    } else setEsito('sbagliata')
  }

  return (
    <form className="carta prova" onSubmit={controlla}>
      <div className="capo">
        <span className="numero" aria-hidden="true">{numero}</span>
        {d.etichetta && <p className="etichetta"><Testo>{d.etichetta}</Testo></p>}
      </div>
      <h2 className="domanda"><Testo>{d.testo}</Testo></h2>
      {d.traduzione && <p className="sotto"><Testo>{d.traduzione}</Testo></p>}
      {d.opzioni ? (
        <fieldset disabled={!!esito}>
          <legend>{d.consegna ?? 'Scegli la risposta giusta.'}</legend>
          <div className="scelte">{d.opzioni.map((o, i) => (
            <label key={o} className={`opzione${esito && d.risposte.includes(o) ? ' si' : esito && o === scelta ? ' no' : ''}`}>
              <input type="radio" name="risposta" value={o} checked={scelta === o} onChange={() => setScelta(o)} />
              <span className="lettera" aria-hidden="true">{'ABCDEFGH'[i]}</span>
              <span>{o}</span>
              {esito && d.risposte.includes(o) && <Check role="img" aria-label="Giusta" />}
              {esito && !d.risposte.includes(o) && o === scelta && <X role="img" aria-label="La tua risposta" />}
            </label>
          ))}</div>
        </fieldset>
      ) : (
        <label className="scrivi">
          <span>{d.consegna ?? 'Scrivi la risposta.'}</span>
          <div><input
            ref={campo} value={scelta} onChange={(e) => setScelta(e.target.value)} disabled={!!esito}
            placeholder="Scrivi qui la risposta" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          /></div>
        </label>
      )}
      <div aria-live="polite">
        {!esito && tentativi > 0 && <p className="errore">Non ancora. Hai un altro tentativo.</p>}
        {aiuto && !esito && d.aiuto && <p className="aiuto"><Lightbulb aria-hidden /><Testo>{d.aiuto}</Testo></p>}
        {esito && (
          <div className={`esito ${esito}`}>
            <p className="verdetto"><span>{esito === 'giusta' ? <Check aria-hidden /> : <X aria-hidden />}</span>{esito === 'giusta' ? 'Giusto!' : 'Soluzione'}</p>
            <p className="soluzione">{d.risposte[0]}</p>
            {d.spiegazione && <p><Testo>{d.spiegazione}</Testo></p>}
          </div>
        )}
      </div>
      <p className="azioni">
        {esito ? (
          <button ref={prossima} type="button" className="principale" onClick={() => onAvanti(esito === 'giusta')}>{ultima ? 'Vedi il risultato' : 'Avanti'}</button>
        ) : (
          <>
            <button className="principale" disabled={!scelta.trim()}>Controlla</button>
            {d.aiuto && !aiuto && <button type="button" className="secondario" onClick={() => setAiuto(true)}>Aiuto</button>}
            <button type="button" className="secondario" onClick={() => setEsito('sbagliata')}>Mostra soluzione</button>
          </>
        )}
      </p>
    </form>
  )
}
