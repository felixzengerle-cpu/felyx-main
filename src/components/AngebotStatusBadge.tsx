import type { AngebotStatus } from '../types/db'

interface BadgeStyle {
  label: string
  color: string
  bg: string
}

const MAP: Record<AngebotStatus, BadgeStyle> = {
  entwurf:   { label: 'Entwurf',   color: '#94A3B8', bg: 'rgba(148,163,184,0.12)' },
  versendet: { label: 'Versendet', color: '#60A5FA', bg: 'rgba(96,165,250,0.12)' },
  angenommen:{ label: 'Angenommen',color: '#4ADE80', bg: 'rgba(74,222,128,0.12)' },
  abgelehnt: { label: 'Abgelehnt', color: '#F87171', bg: 'rgba(248,113,113,0.12)' },
}

interface Props {
  status: AngebotStatus
  size?: 'sm' | 'md'
}

export function AngebotStatusBadge({ status, size = 'sm' }: Props) {
  const s = MAP[status] ?? MAP.entwurf
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: size === 'md' ? '4px 12px' : '2px 9px',
      borderRadius: 20, fontSize: size === 'md' ? 13 : 11,
      fontWeight: 600, color: s.color, background: s.bg,
      whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  )
}

export default AngebotStatusBadge
