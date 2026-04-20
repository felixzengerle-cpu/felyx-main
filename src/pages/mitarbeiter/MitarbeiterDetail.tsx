import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Loader2, Phone, Mail, FileText, Calendar } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, card, fmtDate } from '../../tokens'
import { getMitarbeiter, setMitarbeiterAktiv, listZuweisungenForMitarbeiter, listAbwesenheitenForMitarbeiter } from '../../lib/planung'
import { MitarbeiterForm } from './MitarbeiterForm'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToast } from '../../components/Toast'
import { RolleBadge } from './MitarbeiterList'
import type { Mitarbeiter, Abwesenheit } from '../../types/db'
import type { ZuweisungMitDetails as ZMD } from '../../lib/planung'

const ABWESENHEIT_TYP_LABEL: Record<string, string> = {
  urlaub: 'Urlaub', krank: 'Krank', fortbildung: 'Fortbildung', sonstiges: 'Sonstiges',
}
const ABWESENHEIT_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  beantragt: { label: 'Beantragt', color: C.orange, bg: 'rgba(245,158,11,0.15)' },
  genehmigt: { label: 'Genehmigt', color: C.green,  bg: 'rgba(17,185,129,0.15)' },
  abgelehnt: { label: 'Abgelehnt', color: C.red,    bg: 'rgba(239,68,68,0.15)' },
}
const ZUWEISUNG_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  geplant:      { label: 'Geplant',      color: '#818cf8', bg: 'rgba(99,102,241,0.15)' },
  bestaetigt:   { label: 'Bestätigt',    color: C.green,   bg: 'rgba(17,185,129,0.15)' },
  abgeschlossen:{ label: 'Abgeschlossen',color: C.muted,   bg: 'rgba(100,116,139,0.15)' },
  storniert:    { label: 'Storniert',    color: C.red,     bg: 'rgba(239,68,68,0.15)' },
}

function StatusBadge({ status, config }: { status: string; config: Record<string, { label: string; color: string; bg: string }> }) {
  const cfg = config[status] ?? { label: status, color: C.muted, bg: 'transparent' }
  return (
    <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, color: cfg.color, background: cfg.bg }}>
      {cfg.label}
    </span>
  )
}

export default function MitarbeiterDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()

  const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter | null>(null)
  const [zuweisungen, setZuweisungen] = useState<ZMD[]>([])
  const [abwesenheiten, setAbwesenheiten] = useState<Abwesenheit[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'zuweisungen' | 'abwesenheiten'>('zuweisungen')
  const [showForm, setShowForm] = useState(false)
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)
  const [archiving, setArchiving] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const [m, z, a] = await Promise.all([
        getMitarbeiter(id),
        listZuweisungenForMitarbeiter(id),
        listAbwesenheitenForMitarbeiter(id),
      ])
      if (!m) { navigate('/mitarbeiter'); return }
      setMitarbeiter(m)
      setZuweisungen(z)
      setAbwesenheiten(a)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  async function handleArchive() {
    if (!mitarbeiter) return
    setArchiving(true)
    try {
      await setMitarbeiterAktiv(mitarbeiter.id, !mitarbeiter.aktiv)
      toast.success(mitarbeiter.aktiv ? 'Mitarbeiter archiviert.' : 'Mitarbeiter reaktiviert.')
      await load()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setArchiving(false)
    setShowArchiveConfirm(false)
  }

  const sectionTitle: React.CSSProperties = {
    fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase',
    letterSpacing: '0.06em', margin: '0 0 10px',
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (!mitarbeiter) return null

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <button onClick={() => navigate('/mitarbeiter')} style={{ ...btnGhostStyle, marginBottom: 16 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
        <ArrowLeft size={14} /> Mitarbeiter
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%', background: mitarbeiter.farbe,
            flexShrink: 0, border: `2px solid ${C.border}`,
          }} />
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>
              {mitarbeiter.vorname} {mitarbeiter.nachname}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <RolleBadge rolle={mitarbeiter.rolle} />
              <span style={{
                display: 'inline-flex', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                color: mitarbeiter.aktiv ? C.green : C.muted,
                background: mitarbeiter.aktiv ? 'rgba(17,185,129,0.12)' : 'rgba(100,116,139,0.12)',
              }}>
                {mitarbeiter.aktiv ? 'Aktiv' : 'Archiviert'}
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setShowForm(true)} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            Bearbeiten
          </button>
          <button
            onClick={() => setShowArchiveConfirm(true)}
            style={{ ...btnGhostStyle, color: mitarbeiter.aktiv ? C.orange : C.green }}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
          >
            {mitarbeiter.aktiv ? 'Archivieren' : 'Reaktivieren'}
          </button>
        </div>
      </div>

      {/* Contact card */}
      <div style={{ ...card(), marginBottom: 20 }}>
        <h3 style={sectionTitle}>Kontakt & Info</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {mitarbeiter.telefon && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Phone size={14} style={{ color: C.muted, flexShrink: 0 }} />
              <span style={{ fontSize: 14, color: C.text }}>{mitarbeiter.telefon}</span>
            </div>
          )}
          {mitarbeiter.email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Mail size={14} style={{ color: C.muted, flexShrink: 0 }} />
              <span style={{ fontSize: 14, color: C.text }}>{mitarbeiter.email}</span>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 14, height: 14, borderRadius: '50%', background: mitarbeiter.farbe, flexShrink: 0 }} />
            <span style={{ fontSize: 14, color: C.muted }}>Kalenderfarbe</span>
          </div>
        </div>
        {mitarbeiter.notizen && (
          <div style={{ marginTop: 12, padding: '10px 12px', background: C.surface2, borderRadius: R, fontSize: 13, color: C.muted, lineHeight: 1.6 }}>
            {mitarbeiter.notizen}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
        {(['zuweisungen', 'abwesenheiten'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: 'none', border: 'none', padding: '10px 18px', cursor: 'pointer',
              fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 600,
              color: activeTab === tab ? C.green : C.muted,
              borderBottom: activeTab === tab ? `2px solid ${C.green}` : '2px solid transparent',
              marginBottom: -1,
            }}
          >
            {tab === 'zuweisungen' ? `Zuweisungen (${zuweisungen.length})` : `Abwesenheiten (${abwesenheiten.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'zuweisungen' && (
        <div style={card({ padding: 0 })}>
          {zuweisungen.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: C.muted }}>
              <Calendar size={32} style={{ marginBottom: 12, opacity: 0.4 }} />
              <p style={{ margin: 0 }}>Noch keine Zuweisungen.</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  {['Auftrag', 'Zeitraum', 'Status', 'Notizen'].map(h => (
                    <th key={h} style={{
                      textAlign: 'left', padding: '10px 16px', fontSize: 11, fontWeight: 700,
                      color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em',
                      borderBottom: `1px solid ${C.border}`, background: C.surface2,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {zuweisungen.map(z => (
                  <tr key={z.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td style={{ padding: '11px 16px' }}>
                      {z.auftraege ? (
                        <Link to={`/auftraege/${z.auftraege.id}`} style={{ textDecoration: 'none', color: C.green, fontWeight: 600 }}>
                          {z.auftraege.auftrag_nr} – {z.auftraege.titel}
                        </Link>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '11px 16px', color: C.muted }}>
                      {fmtDate(z.start_date)} – {fmtDate(z.end_date)}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <StatusBadge status={z.status} config={ZUWEISUNG_STATUS_CONFIG} />
                    </td>
                    <td style={{ padding: '11px 16px', color: C.muted }}>{z.notizen ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'abwesenheiten' && (
        <div style={card({ padding: 0 })}>
          {abwesenheiten.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: C.muted }}>
              <FileText size={32} style={{ marginBottom: 12, opacity: 0.4 }} />
              <p style={{ margin: 0 }}>Keine Abwesenheiten eingetragen.</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  {['Typ', 'Zeitraum', 'Status', 'Notizen'].map(h => (
                    <th key={h} style={{
                      textAlign: 'left', padding: '10px 16px', fontSize: 11, fontWeight: 700,
                      color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em',
                      borderBottom: `1px solid ${C.border}`, background: C.surface2,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {abwesenheiten.map(a => (
                  <tr key={a.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td style={{ padding: '11px 16px', color: C.text, fontWeight: 600 }}>
                      {ABWESENHEIT_TYP_LABEL[a.typ] ?? a.typ}
                    </td>
                    <td style={{ padding: '11px 16px', color: C.muted }}>
                      {fmtDate(a.start_date)} – {fmtDate(a.end_date)}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <StatusBadge status={a.status} config={ABWESENHEIT_STATUS_CONFIG} />
                    </td>
                    <td style={{ padding: '11px 16px', color: C.muted }}>{a.notizen ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {showForm && (
        <MitarbeiterForm
          existing={mitarbeiter}
          onSaved={m => { setMitarbeiter(m); setShowForm(false) }}
          onClose={() => setShowForm(false)}
        />
      )}

      {showArchiveConfirm && (
        <ConfirmModal
          title={mitarbeiter.aktiv ? 'Mitarbeiter archivieren' : 'Mitarbeiter reaktivieren'}
          message={mitarbeiter.aktiv
            ? `${mitarbeiter.vorname} ${mitarbeiter.nachname} archivieren? Er/Sie wird nicht mehr in der Planung angezeigt.`
            : `${mitarbeiter.vorname} ${mitarbeiter.nachname} reaktivieren?`
          }
          confirmLabel={mitarbeiter.aktiv ? 'Archivieren' : 'Reaktivieren'}
          destructive={mitarbeiter.aktiv}
          loading={archiving}
          onConfirm={handleArchive}
          onCancel={() => setShowArchiveConfirm(false)}
        />
      )}
    </div>
  )
}
