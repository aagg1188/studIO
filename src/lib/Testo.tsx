import type { ReactNode } from 'react'

const PEZZI = /(==.+?==|\*\*.+?\*\*|\*.+?\*|_{3,})/g

/** Trasforma i pochi segni usati nei contenuti in elementi della pagina. */
export function Testo({ children }: { children: string }): ReactNode {
  return children.split(PEZZI).map((p, i) => {
    if (/^_{3,}$/.test(p)) return <span key={i} className="vuoto"><span aria-hidden="true">___</span><span className="nascosto">spazio vuoto</span></span>
    if (/^==.+==$/.test(p)) return <mark key={i}>{p.slice(2, -2)}</mark>
    if (/^\*\*.+\*\*$/.test(p)) return <strong key={i}>{p.slice(2, -2)}</strong>
    if (/^\*.+\*$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>
    return p
  })
}
