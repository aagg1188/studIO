import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import './stile.css'
import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { ConSessione, useSessione } from './lib/sessione'
import { configurato } from './lib/supabase'
import { Entra, NuovaPassword, Recupera, Registrati } from './pages/Accesso'
import { Casa } from './pages/Casa'

function SoloOspiti({ children }: { children: ReactNode }) {
  return useSessione().sessione ? <Navigate to="/" replace /> : children
}

function App() {
  const { pronta, sessione } = useSessione()
  if (!configurato) return <p className="avviso-pagina">L’app non è ancora collegata al database.</p>
  if (!pronta) return null
  return (
    <Routes>
      <Route path="/" element={sessione ? <Casa sessione={sessione} /> : <Navigate to="/entra" replace />} />
      <Route path="/entra" element={<SoloOspiti><Entra /></SoloOspiti>} />
      <Route path="/registrati" element={<SoloOspiti><Registrati /></SoloOspiti>} />
      <Route path="/recupera" element={<SoloOspiti><Recupera /></SoloOspiti>} />
      <Route path="/nuova-password" element={<NuovaPassword />} />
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
