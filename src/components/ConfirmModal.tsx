import { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave } from '../tokens'

interface Props {
  title: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
}

export function ConfirmModal({
  title, message, confirmLabel = 'Bestätigen', cancelLabel = 'Abbrechen',
  destructive = false, onConfirm, onCancel, loading = false,
}: Props) {
  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, zIndex: 500,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.6)',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: C.surface, borderRadius: R + 4,
          border: `1px solid ${C.border}`, padding: 28, maxWidth: 440, width: '100%', margin: '0 16px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 20 }}>
          {destructive && (
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'rgba(239,68,68,0.1)', border: `1px solid rgba(239,68,68,0.3)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <AlertTriangle size={18} style={{ color: C.red }} />
            </div>
          )}
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: C.text, margin: '0 0 6px' }}>{title}</h3>
            <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.5 }}>{message}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            style={btnGhostStyle}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              ...btn(),
              ...(destructive ? { background: C.red, boxShadow: '0 4px 16px rgba(239,68,68,0.3)' } : {}),
              opacity: loading ? 0.6 : 1,
            }}
            onMouseEnter={destructive ? undefined : btnHover}
            onMouseLeave={destructive ? undefined : btnLeave}
          >
            {loading ? 'Bitte warten…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal
