import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users, Loader2 } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, card } from '../../tokens'
import { listMitarbeiter, countAktiveZuweisungenPerMitarbeiter } from '../../lib/planung'
import { MitarbeiterForm } from './MitarbeiterForm'
import { useToast } from '../../components/Toast'
import type { Mitarbeiter } from '../../types/db'

const ROLLE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  meister:    { label: 'Meister',    color: '#818cf8', bg: 'rgba(99,102,241,0.15)' },
  geselle:    { label: 'Geselle',    color: '#34d399', bg: 'rgba(16,185,129,0.15)' },
  azubi:      { label: 'Azubi',      color: '#a78bfa', bg: 'rgba(139,92,246,0.15)' },
  hilfskraft: { label: 'Hilfskraft', color: '#94a3b8', bg: 'rgba(100,116,139,0.15)' },
}

export function RolleBadge({ rolle }: { rolle: string }) {
  const cfg = ROLLE_CONFIG[rolle] ?? { label: rolle, color: C.muted, bg: 'rgba(0,0,0,0.1)' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600,
      color: cfg.color, background: cfg.bg,
    }}>
      {cfg.label}
    </span>
  )
}

export default function MitarbeiterList() {
  const navigate = useNavigate()
  const toast = useToast()
  const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [nurAktive, setNurAktive] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [list, c] = await Promise.all([
        listMitarbeiter(),
        countAktiveZuweisungenPerMitarbeiter(),
      ])
      setMitarbeiter(list)
      setCounts(c)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = nurAktive ? mitarbeiter.filter(m => m.aktiv) : mitarbeiter

  const thStyle: React.CSSProperties = {
    textAlign: 'left', padding: '10px 16px', fontSize: 11, fontWeight: 700,
    color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em',
    borderBottom: `1px solid ${C.border}`, background: C.surface2,
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Mitarbeiter</h1>
          <p style={{ color: C.muted, fontSize: 13, margin: '4px 0 0' }}>
            {filtered.length} {nurAktive ? 'aktive' : ''} Mitarbeiter
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => navigate('/planung')}
            style={btnGhostStyle}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
          >
            Planung öffnen
          </button>
          <button
            onClick={() => setShowForm(true)}
            style={btn()}
            onMouseEnter={btnHover}
            onMouseLeave={btnLeave}
          >
            <Plus size={15} /> Neuer Mitarbeiter
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: C.muted, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={nurAktive}
            onChange={e => setNurAktive(e.target.checked)}
            style={{ accentColor: C.green }}
          />
          Nur aktive
        </label>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ ...card(), textAlign: 'center', padding: 60 }}>
          <Users size={40} style={{ color: C.muted, marginBottom: 16, opacity: 0.4 }} />
          <p style={{ color: C.muted, margin: 0, fontSize: 15 }}>
            {nurAktive ? 'Keine aktiven Mitarbeiter.' : 'Noch keine Mitarbeiter angelegt.'}
          </p>
          <button
            onClick={() => setShowForm(true)}
            style={{ ...btn(), marginTop: 16 }}
            onMouseEnter={btnHover}
            onMouseLeave={btnLeave}
          >
            <Plus size={14} /> Ersten Mitarbeiter anlegen
          </button>
        </div>
      ) : (
        <div style={{ ...card({ padding: 0 }), overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                {['Name', 'Rolle', 'Telefon', 'E-Mail', 'Farbe', 'Status', 'Aktive Zuweisungen'].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(m => (
                <tr
                  key={m.id}
                  onClick={() => navigate(`/mitarbeiter/${m.id}`)}
                  style={{ cursor: 'pointer', borderBottom: `1px solid ${C.border}` }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: C.text }}>
                    {m.vorname} {m.nachname}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <RolleBadge rolle={m.rolle} />
                  </td>
                  <td style={{ padding: '12px 16px', color: C.muted, fontSize: 13 }}>
                    {m.telefon ?? '—'}
                  </td>
                  <td style={{ padding: '12px 16px', color: C.muted, fontSize: 13 }}>
                    {m.email ?? '—'}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{
                      width: 20, height: 20, borderRadius: '50%',
                      background: m.farbe, border: `1px solid ${C.border}`,
                    }} />
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      display: 'inline-flex', padding: '2px 8px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                      color: m.aktiv ? C.green : C.muted,
                      background: m.aktiv ? 'rgba(17,185,129,0.12)' : 'rgba(100,116,139,0.12)',
                    }}>
                      {m.aktiv ? 'Aktiv' : 'Archiviert'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', color: C.text, fontSize: 13 }}>
                    {counts[m.id] ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <MitarbeiterForm
          onSaved={() => { setShowForm(false); load() }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}
