import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { ensureSuperAdmin } from './firebase/seedSuperAdmin.ts'

if (import.meta.env.DEV) {
  ensureSuperAdmin().catch((err) => {
    console.warn('[Seed] Super admin setup skipped:', err)
  })

  ;(window as Window & { ensureSuperAdmin?: typeof ensureSuperAdmin }).ensureSuperAdmin = ensureSuperAdmin
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
