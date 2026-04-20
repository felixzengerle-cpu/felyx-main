import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, MoreVertical, Loader2, FileText, Briefcase } from 'lucide-react'
import { C, R, btnGhostStyle, btnGhostHover, btnGhostLeave, card, fmtDate, fmtEUR, inputStyle } from '../../tokens'
import { getKunde, setKundeAktiv, updateKunde } from '../../lib/kunden'
import { listAuftraege } from '../../lib/auftraege'
import { supabase } from '../../supabase'
import { KundenForm } from './KundenForm'
import { AuftragStatusBadge } from '../../components/AuftragStatusBadge'
import { useToast } from '../../components/Toast'
import type { Kunde, Rechnung } from '../../types/db'
import type { AuftragMitKunde } from '../../lib/auftraege'

type Tab = 'auftraege' | 'rechnungen' | 'notizen'

export default function KundeDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()

  const [kunde, setKunde] = useState<Kunde | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('auftraege')
  const [auftraege, setAuftraege] = useState<AuftragMitKunde[]>([])
  const [rechnungen, setRechnungen] = useState<Rechnung[]>([])
  const [notizen, setNotizen] = useState('')
  const [showMenu, setShowMenu] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [savingNotizen, setSavingNotizen] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const k = await getKunde(id)
      if (!k) { navigate('/kunden'); return }
      setKunde(k)
      setNotizen(k.notizen ?? '')
      const [af, re] = await Promise.all([
        listAuftraege({ kundeId: id }),
        supabase.from('rechnungen').select('*').eq('kunde_id', id).order('rechnungsdatum', { ascending: false }).then(r => r.data ?? []),
      ])
      setAuftraege(af)
      setRechnungen(re as Rechnung[])
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  async function handleToggleAktiv() {
    if (!kunde) return
    setShowMenu(false)
    try {
      await setKundeAktiv(kunde.id, !kunde.aktiv)
      setKunde(k => k ? { ...k, aktiv: !k.aktiv } : k)
      toast.success(kunde.aktiv ? 'Kunde archiviert.' : 'Kunde reaktiviert.')
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  async function saveNotizen() {
    if (!kunde) return
    setSavingNotizen(true)
    try {
      await updateKunde(kunde.id, { notizen })
      toast.success('Notizen gespeichert.')
    } catch (err: unknown) { toast.error((err as Error).message) }
    setSavingNotizen(false)
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (!kunde) return null

  const TabBtn = ({ t, label }: { t: Tab; label: string }) => (
    <button
      onClick={() => setTab(t)}
      style={{
        background: 'none', border: 'none', padding: '10px 16px', cursor: 'pointer',
        fontSize: 14, fontWeight: 600, fontFamily: "'DM Sans',sans-serif",
        color: tab === t ? C.green : C.muted,
        borderBottom: tab === t ? `2px solid ${C.green}` : '2px solid transparent',
        transition: 'color 0.15s',
      }}
    >
      {label}
    </button>
  )

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", maxWidth: 960, margin: '0 auto' }}>
      {/* Breadcrumb */}
      <button onClick={() => navigate('/kunden')} style={{ ...btnGhostStyle, marginBottom: 16 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
        <ArrowLeft size={14} /> Kunden
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: C.text, margin: 0 }}>{kunde.firmenname}</h1>
            {kunde.kundentyp && (
              <span style={{ fontSize: 11, color: C.muted, background: C.surface2, padding: '2px 8px', borderRadius: 10, fontWeight: 600, textTransform: 'uppercase' }}>
                {kunde.kundentyp}
              </span>
            )}
            <span style={{
              fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
              color: kunde.aktiv ? C.green : C.grey,
              background: kunde.aktiv ? 'rgba(17,185,129,0.12)' : 'rgba(100,116,139,0.12)',
            }}>
              {kunde.aktiv ? 'Aktiv' : 'Archiviert'}
            </span>
          </div>
          {kunde.ansprechpartner && <p style={{ color: C.muted, fontSize: 14, margin: '6px 0 0' }}>{kunde.ansprechpartner}</p>}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowMenu(m => !m)}
            style={{ ...btnGhostStyle, padding: '8px 10px' }}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
          >
            <MoreVertical size={16} />
          </button>
          {showMenu && (
            <div style={{
              position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 100,
              background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
              minWidth: 160, boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            }}>
              {[
                { label: 'Bearbeiten', action: () => { setShowMenu(false); setShowEditForm(true) } },
                { label: kunde.aktiv ? 'Archivieren' : 'Reaktivieren', action: handleToggleAktiv },
              ].map(item => (
                <button
                  key={item.label}
                  onClick={item.action}
                  style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '10px 14px', fontSize: 13, color: C.text, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Info cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <div style={card()}>
          <h3 style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Kontakt</h3>
          <Row label="Ansprechpartner" value={kunde.ansprechpartner} />
          <Row label="E-Mail" value={kunde.email} />
          <Row label="Telefon" value={kunde.telefon} />
        </div>
        <div style={card()}>
          <h3 style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Adressen</h3>
          <Row label="Adresse" value={kunde.adresse} multiline />
          <Row label="Rechnungsadresse" value={kunde.rechnungsadresse} multiline />
          <Row label="Standard-Einsatzadresse" value={kunde.einsatzadresse_default} multiline />
          {kunde.ust_id && <Row label="USt-ID" value={kunde.ust_id} />}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
        <TabBtn t="auftraege" label={`Aufträge (${auftraege.length})`} />
        <TabBtn t="rechnungen" label={`Rechnungen (${rechnungen.length})`} />
        <TabBtn t="notizen" label="Notizen" />
      </div>

      {tab === 'auftraege' && (
        auftraege.length === 0 ? (
          <Empty icon={Briefcase} text="Noch keine Aufträge für diesen Kunden." />
        ) : (
          <div style={card({ padding: 0, overflow: 'hidden' })}>
            {auftraege.map(a => (
              <div
                key={a.id}
                onClick={() => navigate(`/auftraege/${a.id}`)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', borderBottom: `1px solid ${C.border}`, cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <div>
                  <span style={{ fontSize: 11, color: C.muted, marginRight: 8 }}>{a.auftrag_nr}</span>
                  <span style={{ fontWeight: 600, color: C.text }}>{a.titel}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {a.vereinbarter_preis != null && (
                    <span style={{ fontSize: 13, color: C.muted }}>{fmtEUR(a.vereinbarter_preis)}</span>
                  )}
                  <AuftragStatusBadge status={a.status} />
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'rechnungen' && (
        rechnungen.length === 0 ? (
          <Empty icon={FileText} text="Noch keine Rechnungen für diesen Kunden." />
        ) : (
          <div style={card({ padding: 0, overflow: 'hidden' })}>
            {rechnungen.map(r => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <span style={{ fontWeight: 600, color: C.text, marginRight: 8 }}>{r.rechnung_nr}</span>
                  <span style={{ fontSize: 12, color: C.muted }}>{fmtDate(r.rechnungsdatum)}</span>
                </div>
                <span style={{ fontSize: 14, color: C.text }}>{fmtEUR(r.brutto_betrag)}</span>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'notizen' && (
        <div style={card()}>
          <textarea
            value={notizen}
            onChange={e => setNotizen(e.target.value)}
            onBlur={saveNotizen}
            placeholder="Notizen zu diesem Kunden…"
            rows={8}
            style={{ ...inputStyle, resize: 'vertical', marginBottom: 8 }}
          />
          <div style={{ fontSize: 12, color: C.muted }}>{savingNotizen ? 'Wird gespeichert…' : 'Automatisch gespeichert beim Verlassen des Feldes.'}</div>
        </div>
      )}

      {showEditForm && (
        <KundenForm
          existing={kunde}
          onSaved={k => { setKunde(k); setShowEditForm(false) }}
          onClose={() => setShowEditForm(false)}
        />
      )}
    </div>
  )
}

function Row({ label, value, multiline = false }: { label: string; value: string | null | undefined; multiline?: boolean }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <span style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>{label}: </span>
      <span style={{ fontSize: 13, color: value ? C.text : C.grey, whiteSpace: multiline ? 'pre-line' : undefined }}>
        {value || '—'}
      </span>
    </div>
  )
}

function Empty({ icon: Icon, text }: { icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>; text: string }) {
  return (
    <div style={{ padding: '40px 20px', textAlign: 'center', color: C.muted }}>
      <Icon size={32} style={{ opacity: 0.3, marginBottom: 10 }} />
      <p style={{ margin: 0, fontSize: 14 }}>{text}</p>
    </div>
  )
}
