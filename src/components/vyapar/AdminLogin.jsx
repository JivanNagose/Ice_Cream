import { useState } from 'react'
import { Lock, User, Eye, EyeOff, ArrowLeft, IceCreamCone, ShieldCheck, AlertCircle } from 'lucide-react'
import { useStore } from '../../context/StoreContext'

export default function AdminLogin({ onSuccess, onBackToStorefront }) {
  const { state } = useStore()
  const { settings } = state

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const expectedUser = settings.adminUsername || 'admin'
  const expectedPass = settings.adminPassword || 'jivan123'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (username.trim() === expectedUser && password === expectedPass) {
      setError('')
      onSuccess()
    } else {
      setError('Invalid username or password. Please check your Jivan admin credentials.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Subtle decorative glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-rose-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/25 blur-3xl" />

      <div className="w-full max-w-md relative z-10 space-y-5">
        <button
          type="button"
          onClick={onBackToStorefront}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Public Storefront
        </button>

        <div className="bg-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
          {/* Card Header */}
          <div className="px-7 pt-7 pb-5 bg-gradient-to-br from-slate-50 to-indigo-50/60 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/25">
                <IceCreamCone className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900 leading-tight">
                  {settings.businessName}
                </h1>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600 mt-0.5">
                  Jivan Admin Login
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              Sign in to access GST billing, scheme calculations, cold room inventory, party ledgers, reports, and storefront controls.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  autoFocus
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 transition-colors"
            >
              Sign In to Jivan Panel
            </button>

            <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 flex items-start gap-2.5 text-[11px] text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  {expectedPass === 'jivan123' ? 'Default Demo Credentials' : 'Admin Access'}
                </div>
                {expectedPass === 'jivan123' ? (
                  <div className="mt-0.5">
                    Username:{' '}
                    <code className="px-1.5 py-0.5 rounded bg-white border border-amber-200 font-mono font-bold">
                      {expectedUser}
                    </code>{' '}
                    · Password:{' '}
                    <code className="px-1.5 py-0.5 rounded bg-white border border-amber-200 font-mono font-bold">
                      jivan123
                    </code>
                    <span className="block text-[10px] text-amber-700 mt-0.5">
                      You can change username &amp; password anytime in Settings &amp; Backup.
                    </span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-amber-800">
                    Sign in with your custom administrator credentials configured in Jivan Settings.
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          Protected local admin gate · Powered by <strong className="text-slate-200">Jivan GST Suite</strong>
        </p>
      </div>
    </div>
  )
}
