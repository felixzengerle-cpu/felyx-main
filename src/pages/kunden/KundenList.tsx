import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Search, Plus, Loader2 } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, card } from '../../tokens'
import { listKunden } from '../../lib/kunden'
import { KundenForm } from './KundenForm'
import type { Kunde } from '../../types/db'

function parseOrt(adresse: string | null): string {
  if (!adresse) return '—'
  const lines = adresse.trim().split('\n')
  const last = lines[lines.length - 1].trim()
  // Try to extract city from "12345 Stadt" or just return last line
  const match = last.match(/^\d{4,5}\s+(.+)$/)
  return match ? match[1] : last
}

export default function KundenList() {
  const navigate = useNavigate()
  const [kunden, setKunden] = useState<Kunde[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [nurAktive, setNurAktive] = useState(true)
  const [showForm, setShowForm] = useState(false)

  async function load() {
    setLoading(true)
    try { setKunden(await listKunden()) } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = kunden
    .filter(k => nurAktive ? k.aktiv : true)
    .filter(k => {
      if (!search) return true
      const q = search.toLowerCase()
      return (
        k.firmenname.toLowerCase().includes(q) ||
        k.ansprechpartner?.toLowerCase().includes(q) ||
        k.email?.toLowerCase().includes(q) ||
        k.telefon?.toLowerCase().includes(q) ||
        k.adresse?.toLowerCase().includes(q)
      )
    })

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '10px 16px', fontSize: 11,
    fontWeight: 600, color: C.muted, textTransform: 'uppercase',
    letterSpacing: '0.06em', borderBottom: `1px solid ${C.border}`,
    background: C.surface2,
  }
  const tdStyle: React.CSSProperties = {
    padding: '12px 16px', borderBottom: `1px solid ${C.border}`,
    color: C.text, fontSize: 14,
  }

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Kunden</h1>
          <p style={{ color: C.muted, fontSize: 13, margin: '4px 0 0' }}>{kunden.length} Kunden insgesamt</p>
        </div>
        <button style={btn()} onMouseEnter={btnHover} onMouseLeave={btnLeave} onClick={() => setShowForm(true)}>
          <Plus size={15} /> Neuer Kunde
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: C.muted }} />
          <input
            placeholder="Suche nach Name, E-Mail, Adresse…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: C.text, fontSize: 14, padding: '9px 12px 9px 36px', fontFamily: "'DM Sans',sans-serif", outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: C.muted, cursor: 'pointer' }}>
          <input type="checkbox" checked={nurAktive} onChange={e => setNurAktive(e.target.checked)} />
          Nur aktive
        </label>
      </div>

      {/* Table */}
      <div style={card({ padding: 0, overflow: 'hidden' })}>
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <Users size={36} style={{ color: C.muted, opacity: 0.3, marginBottom: 12 }} />
            <p style={{ color: C.muted, margin: 0 }}>
              {search || !nurAktive ? 'Keine Kunden gefunden.' : 'Noch keine Kunden. Erstellen Sie Ihren ersten Kunden.'}
            </p>
            {!search && nurAktive && (
              <button style={{ ...btn(), marginTop: 16 }} onMouseEnter={btnHover} onMouseLeave={btnLeave} onClick={() => setShowForm(true)}>
                <Plus size={14} /> Ersten Kunden anlegen
              </button>
            )}
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                {['Firmenname', 'Ansprechpartner', 'Telefon', 'E-Mail', 'Ort', 'Status'].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(k => (
                <tr
                  key={k.id}
                  onClick={() => navigate(`/kunden/${k.id}`)}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ ...tdStyle, fontWeight: 600 }}>
                    {k.firmenname}
                    {k.kundentyp && (
                      <span style={{ fontSize: 10, color: C.muted, marginLeft: 8, background: C.surface2, padding: '1px 6px', borderRadius: 10 }}>
                        {k.kundentyp}
                      </span>
                    )}
                  </td>
                  <td style={tdStyle}>{k.ansprechpartner || '—'}</td>
                  <td style={{ ...tdStyle, color: C.muted }}>{k.telefon || '—'}</td>
                  <td style={{ ...tdStyle, color: C.muted }}>{k.email || '—'}</td>
                  <td style={{ ...tdStyle, color: C.muted }}>{parseOrt(k.adresse)}</td>
                  <td style={tdStyle}>
                    <span style={{
                      display: 'inline-block', padding: '2px 9px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                      color: k.aktiv ? C.green : C.grey,
                      background: k.aktiv ? 'rgba(17,185,129,0.12)' : 'rgba(100,116,139,0.12)',
                    }}>
                      {k.aktiv ? 'Aktiv' : 'Archiviert'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <KundenForm
          onSaved={k => { load(); setShowForm(false); navigate(`/kunden/${k.id}`) }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}
