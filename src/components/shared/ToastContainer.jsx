import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { useStore } from '../../context/StoreContext'

export default function ToastContainer() {
  const { toasts, dismissToast } = useStore()
  if (!toasts.length) return null

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const isErr = t.type === 'error'
        const isInfo = t.type === 'info'
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
              isErr
                ? 'bg-rose-600 text-white border-rose-700'
                : isInfo
                  ? 'bg-slate-900 text-white border-slate-800'
                  : 'bg-emerald-600 text-white border-emerald-700'
            }`}
          >
            {isErr ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : isInfo ? (
              <Info className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-75 hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
