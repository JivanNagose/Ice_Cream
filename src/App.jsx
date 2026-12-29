import { useState, useEffect } from 'react'
import { StoreProvider } from './context/StoreContext'
import Storefront from './components/storefront/Storefront'
import VyaparShell from './components/vyapar/VyaparShell'
import AdminLogin from './components/vyapar/AdminLogin'
import ToastContainer from './components/shared/ToastContainer'

const AUTH_SESSION_KEY = 'jivan_admin_authenticated'

export default function App() {
  const [mode, setMode] = useState('storefront') // 'storefront' | 'login' | 'admin'
  const [authenticated, setAuthenticated] = useState(() => {
    try {
      return sessionStorage.getItem(AUTH_SESSION_KEY) === 'true'
    } catch {
      return false
    }
  })

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [mode])

  const openAdmin = () => {
    if (authenticated) setMode('admin')
    else setMode('login')
  }

  const handleLoginSuccess = () => {
    setAuthenticated(true)
    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, 'true')
    } catch {
      // ignore storage failure
    }
    setMode('admin')
  }

  const handleLogout = () => {
    setAuthenticated(false)
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY)
    } catch {
      // ignore
    }
    setMode('login')
  }

  return (
    <StoreProvider>
      {mode === 'storefront' && <Storefront onOpenAdmin={openAdmin} />}
      {mode === 'login' && (
        <AdminLogin
          onSuccess={handleLoginSuccess}
          onBackToStorefront={() => setMode('storefront')}
        />
      )}
      {mode === 'admin' && authenticated && (
        <VyaparShell
          onBackToStorefront={() => setMode('storefront')}
          onLogout={handleLogout}
        />
      )}
      <ToastContainer />
    </StoreProvider>
  )
}
