import { Atom, Book, BookOpen, Calculator, ChevronLeft, FlaskConical, Globe, Landmark, Map, Palette, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

export const ICONE: Record<string, LucideIcon> = {
  inglese: Globe, latino: Landmark, italiano: BookOpen, matematica: Calculator, storia: Book,
  geografia: Map, scienze: FlaskConical, fisica: Atom, arte: Palette,
}

/** La barra in alto con il ritorno alla pagina precedente. */
export function Testata({ verso, indietro, titolo, sotto }: { verso: string; indietro: string; titolo: ReactNode; sotto: string }) {
  return (
    <header className="testata">
      <Link to={verso} className="indietro"><ChevronLeft aria-hidden />{indietro}</Link>
      <div>{titolo}<small>{sotto}</small></div>
    </header>
  )
}

/** Il riquadro sfumato con il titolo della pagina. */
export function Riquadro({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <div className="riquadro">
      <h1>{titolo}</h1>
      <p>{children}</p>
    </div>
  )
}
