import type { AuftragStatus } from '../types/db'

interface BadgeStyle {
  label: string
  color: string
  bg: string
}

const MAP: Record<AuftragStatus, BadgeStyle> = {
  anfrage:       { label: 'Anfrage',        color: '#94A3B8', bg: 'rgba(148,163,184,0.12)' },
  angebot:       { label: 'Angebot',        color: '#60A5FA', bg: 'rgba(96,165,250,0.12)' },
  angenommen:    { label: 'Angenommen',     color: '#818CF8', bg: 'rgba(129,140,248,0.12)' },
  geplant:       { label: 'Geplant',        color: '#A78BFA', bg: 'rgba(167,139,250,0.12)' },
  in_bearbeitung:{ label: 'In Bearbeitung', color: '#FBBF24', bg: 'rgba(251,191,36,0.12)' },
  abgeschlossen: { label: 'Abgeschlossen',  color: '#34D399', bg: 'rgba(52,211,153,0.12)' },
  berechnet:     { label: 'Berechnet',      color: '#2DD4BF', bg: 'rgba(45,212,191,0.12)' },
  bezahlt:       { label: 'Bezahlt',        color: '#4ADE80', bg: 'rgba(74,222,128,0.12)' },
  storniert:     { label: 'Storniert',      color: '#F87171', bg: 'rgba(248,113,113,0.12)' },
}

interface Props {
  status: AuftragStatus
  size?: 'sm' | 'md'
}

export function AuftragStatusBadge({ status, size = 'sm' }: Props) {
  const s = MAP[status] ?? MAP.anfrage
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

export default AuftragStatusBadge

/** Human-readable label without rendering the badge */
export function auftragStatusLabel(status: AuftragStatus): string {
  return MAP[status]?.label ?? status
}

export const AUFTRAG_STATUS_ORDER: AuftragStatus[] = [
  'anfrage', 'angebot', 'angenommen', 'geplant',
  'in_bearbeitung', 'abgeschlossen', 'berechnet', 'bezahlt', 'storniert',
]

export const ALLOWED_TRANSITIONS: Record<AuftragStatus, AuftragStatus[]> = {
  anfrage:       ['angebot', 'angenommen', 'storniert'],
  angebot:       ['angenommen', 'storniert', 'anfrage'],
  angenommen:    ['geplant', 'in_bearbeitung', 'storniert'],
  geplant:       ['in_bearbeitung', 'angenommen', 'storniert'],
  in_bearbeitung:['abgeschlossen', 'geplant', 'storniert'],
  abgeschlossen: ['berechnet', 'in_bearbeitung'],
  berechnet:     ['bezahlt', 'abgeschlossen'],
  bezahlt:       ['berechnet'],
  storniert:     ['anfrage'],
}
