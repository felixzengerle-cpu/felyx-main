import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Loader2 } from 'lucide-react'
import { C, R, card, fmtEUR, fmtDate } from '../../tokens'
import { listAngebote } from '../../lib/angebote'
import { AngebotStatusBadge } from '../../components/AngebotStatusBadge'
import type { Angebot, AngebotStatus } from '../../types/db'

// Extended type for the joined query
interface AngebotMitJoin extends Angebot {
  auftraege?: { auftrag_nr: string; kunden?: { firmenname: string } | null } | null
}

export default function AngeboteList() {
  const navigate = useNavigate()
  const [angebote, setAngebote] = useState<AngebotMitJoin[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<AngebotStatus | ''>('')

  async function load() {
    setLoading(true)
    try {
      const data = await listAngebote()
      setAngebote(data as AngebotMitJoin[])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = angebote.filter(a => !statusFilter || a.status === statusFilter)

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '10px 16px', fontSize: 11,
    fontWeight: 600, color: C.muted, textTransform: 'uppercase',
    letterSpacing: '0.06em', borderBottom: `1px solid ${C.border}`,
    background: C.surface2,
  }
  const tdStyle: React.CSSProperties = {
    padding: '12px 16px', borderBottom: `1px solid ${C.border}`, color: C.text, fontSize: 14,
  }

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Angebote</h1>
          <p style={{ color: C.muted, fontSize: 13, margin: '4px 0 0' }}>{angebote.length} Angebote insgesamt</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as AngebotStatus | '')}
          style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: statusFilter ? C.text : C.muted, fontSize: 13, padding: '7px 12px', fontFamily: "'DM Sans',sans-serif", outline: 'none' }}
        >
          <option value="">Alle Status</option>
          <option value="entwurf">Entwurf</option>
          <option value="versendet">Versendet</option>
          <option value="angenommen">Angenommen</option>
          <option value="abgelehnt">Abgelehnt</option>
        </select>
      </div>

      <div style={card({ padding: 0, overflow: 'hidden' })}>
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <FileText size={36} style={{ color: C.muted, opacity: 0.3, marginBottom: 12 }} />
            <p style={{ color: C.muted, margin: 0 }}>
              {statusFilter ? 'Keine Angebote mit diesem Status.' : 'Noch keine Angebote.'}
            </p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                {['Angebot-Nr', 'Auftrag-Nr', 'Kunde', 'Titel', 'Brutto', 'Status', 'Gültig bis', 'Versendet am'].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr
                  key={a.id}
                  onClick={() => navigate(`/auftraege/${a.auftrag_id}/angebote/${a.id}`)}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ ...tdStyle, fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: C.muted }}>{a.angebot_nr}</td>
                  <td style={{ ...tdStyle, fontSize: 12, color: C.muted, fontFamily: "'JetBrains Mono',monospace" }}>
                    {(a as AngebotMitJoin).auftraege?.auftrag_nr ?? '—'}
                  </td>
                  <td style={{ ...tdStyle, color: C.muted }}>
                    {(a as AngebotMitJoin).auftraege?.kunden?.firmenname ?? '—'}
                  </td>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>{a.titel}</td>
                  <td style={tdStyle}>{fmtEUR(a.brutto_betrag)}</td>
                  <td style={tdStyle}><AngebotStatusBadge status={a.status} /></td>
                  <td style={{ ...tdStyle, color: C.muted }}>{a.gueltig_bis ? fmtDate(a.gueltig_bis) : '—'}</td>
                  <td style={{ ...tdStyle, color: C.muted }}>{a.versendet_am ? fmtDate(a.versendet_am) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
