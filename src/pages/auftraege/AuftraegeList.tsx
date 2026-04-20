import { useNavigate } from 'react-router-dom'
import { Briefcase } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { de } from 'date-fns/locale'
import { C, R, fmtEUR, card } from '../../tokens'
import { AuftragStatusBadge } from '../../components/AuftragStatusBadge'
import type { AuftragMitKunde } from '../../lib/auftraege'

interface Props {
  auftraege: AuftragMitKunde[]
  onReload: () => void
}

export default function AuftraegeList({ auftraege, onReload: _ }: Props) {
  const navigate = useNavigate()

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '10px 16px', fontSize: 11,
    fontWeight: 600, color: C.muted, textTransform: 'uppercase',
    letterSpacing: '0.06em', borderBottom: `1px solid ${C.border}`,
    background: C.surface2,
  }
  const tdStyle: React.CSSProperties = {
    padding: '12px 16px', borderBottom: `1px solid ${C.border}`, color: C.text, fontSize: 14,
  }

  if (auftraege.length === 0) return (
    <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted }}>
      <Briefcase size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
      <p style={{ margin: 0 }}>Keine Aufträge gefunden.</p>
    </div>
  )

  return (
    <div style={card({ padding: 0, overflow: 'hidden' })}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <thead>
          <tr>
            {['Nr.', 'Titel', 'Kunde', 'Preis', 'Preistyp', 'Status', 'Zuletzt aktiv'].map(h => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {auftraege.map(a => (
            <tr
              key={a.id}
              onClick={() => navigate(`/auftraege/${a.id}`)}
              style={{ cursor: 'pointer' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <td style={{ ...tdStyle, color: C.muted, fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{a.auftrag_nr}</td>
              <td style={{ ...tdStyle, fontWeight: 600, maxWidth: 240 }}>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.titel}</div>
              </td>
              <td style={{ ...tdStyle, color: C.muted }}>{a.kunden?.firmenname ?? '—'}</td>
              <td style={tdStyle}>{a.vereinbarter_preis != null ? fmtEUR(a.vereinbarter_preis) : <span style={{ color: C.grey }}>—</span>}</td>
              <td style={{ ...tdStyle, color: C.muted, fontSize: 12 }}>{a.preistyp ?? '—'}</td>
              <td style={tdStyle}><AuftragStatusBadge status={a.status} /></td>
              <td style={{ ...tdStyle, color: C.muted, fontSize: 12 }}>
                {formatDistanceToNow(new Date(a.updated_at), { locale: de, addSuffix: true })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
