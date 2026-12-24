import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import './stile.css'
import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { ConSessione, useSessione } from './lib/sessione'
import { configurato } from './lib/supabase'
import { Entra, NuovaPassword, Registrati } from './pages/Accesso'
import { Amici } from './pages/Amici'
import { Account, Cornice, Materie, PaginaMateria } from './pages/Casa'
import { Contenuto } from './pages/Contenuto'

function SoloOspiti({ children }: { children: ReactNode }) {
  return useSessione().sessione ? <Navigate to="/" replace /> : children
}

function App() {
  const { pronta, sessione } = useSessione()
  if (!configurato) return <p className="avviso-pagina">L’app non è ancora collegata al database.</p>
  if (!pronta) return null
  return (
    <Routes>
      <Route element={sessione ? <Cornice /> : <Navigate to="/entra" replace />}>
        <Route path="/" element={<Materie />} />
        <Route path="/materia/:slug" element={<PaginaMateria />} />
        <Route path="/quiz/:id" element={<Contenuto tipo="quiz" />} />
        <Route path="/presentazione/:id" element={<Contenuto tipo="presentazione" />} />
        <Route path="/account" element={<Account />} />
        <Route path="/amici" element={<Amici />} />
      </Route>
      <Route path="/entra" element={<SoloOspiti><Entra /></SoloOspiti>} />
      <Route path="/registrati" element={<SoloOspiti><Registrati /></SoloOspiti>} />
      <Route path="/nuova-password" element={sessione ? <NuovaPassword /> : <Navigate to="/entra" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ConSessione>
        <App />
      </ConSessione>
    </BrowserRouter>
  </StrictMode>,
)
