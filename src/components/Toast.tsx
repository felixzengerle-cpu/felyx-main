import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { CheckCircle, XCircle, Info, X } from 'lucide-react'
import { C, R } from '../tokens'

type ToastType = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  message: string
  type: ToastType
}

interface ToastContextValue {
  success: (msg: string) => void
  error: (msg: string) => void
  info: (msg: string) => void
}

const ToastContext = createContext<ToastContextValue>({
  success: () => {},
  error: () => {},
  info: () => {},
})

let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  function dismiss(id: number) {
    setToasts(t => t.filter(x => x.id !== id))
  }

  const addToast = useCallback((message: string, type: ToastType, duration = 4500) => {
    const id = nextId++
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => dismiss(id), duration)
  }, [])

  const ctx: ToastContextValue = {
    success: msg => addToast(msg, 'success'),
    error:   msg => addToast(msg, 'error', 6000),
    info:    msg => addToast(msg, 'info'),
  }

  const colors: Record<ToastType, { border: string; icon: string; bg: string }> = {
    success: { border: C.green, icon: C.green, bg: 'rgba(17,185,129,0.1)' },
    error:   { border: C.red,   icon: C.red,   bg: 'rgba(239,68,68,0.1)' },
    info:    { border: C.muted, icon: C.muted, bg: 'rgba(122,155,181,0.1)' },
  }

  const icons: Record<ToastType, typeof CheckCircle> = {
    success: CheckCircle,
    error:   XCircle,
    info:    Info,
  }

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      {/* Toast stack — bottom right */}
      <div style={{
        position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
        display: 'flex', flexDirection: 'column-reverse', gap: 10,
        maxWidth: 380, pointerEvents: 'none',
      }}>
        {toasts.map(t => {
          const c = colors[t.type]
          const Icon = icons[t.type]
          return (
            <div key={t.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '12px 14px', borderRadius: R,
              background: C.surface, border: `1px solid ${c.border}`,
              boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
              pointerEvents: 'all', animation: 'slideUp 0.2s ease',
            }}>
              <Icon size={16} style={{ color: c.icon, flexShrink: 0, marginTop: 2 }} />
              <span style={{ flex: 1, fontSize: 13, color: C.text, lineHeight: 1.5 }}>{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: 2, display: 'flex' }}
              >
                <X size={14} />
              </button>
            </div>
          )
        })}
      </div>
      <style>{`@keyframes slideUp{from{transform:translateY(10px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
