import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, MoreVertical, Loader2, Plus, ChevronDown, Trash2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { de } from 'date-fns/locale'
import {
  C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave,
  card, fmtEUR, fmtDate, inputStyle, labelStyle,
} from '../../tokens'
import { getAuftrag, updateAuftrag, updateAuftragStatus, deleteAuftrag } from '../../lib/auftraege'
import { listAngebote, createAngebot } from '../../lib/angebote'
import { listZuweisungenForAuftrag, deleteZuweisung } from '../../lib/planung'
import { supabase } from '../../supabase'
import { AuftragStatusBadge, ALLOWED_TRANSITIONS, auftragStatusLabel, AUFTRAG_STATUS_ORDER } from '../../components/AuftragStatusBadge'
import { AngebotStatusBadge } from '../../components/AngebotStatusBadge'
import { AuftragForm } from './AuftragForm'
import { DokumenteCard } from './DokumenteCard'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToast } from '../../components/Toast'
import { useBetrieb } from '../../context/BetriebContext'
import { ZuweisungDrawer } from '../planung/ZuweisungDrawer'
import type { Auftrag, Angebot, AuftragStatus, Rechnung } from '../../types/db'
import type { AuftragMitKunde } from '../../lib/auftraege'
import type { ZuweisungMitDetails } from '../../lib/planung'

const DESTRUCTIVE_TRANSITIONS: AuftragStatus[] = ['storniert']

export default function AuftragDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const { betrieb } = useBetrieb()

  const [auftrag, setAuftrag] = useState<AuftragMitKunde | null>(null)
  const [angebote, setAngebote] = useState<Angebot[]>([])
  const [rechnungen, setRechnungen] = useState<Rechnung[]>([])
  const [loading, setLoading] = useState(true)
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showKebab, setShowKebab] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showStatusConfirm, setShowStatusConfirm] = useState<AuftragStatus | null>(null)
  const [editingNotizen, setEditingNotizen] = useState(false)
  const [notizen, setNotizen] = useState('')
  const [savingNotizen, setSavingNotizen] = useState(false)
  const [editingCrewNotizen, setEditingCrewNotizen] = useState(false)
  const [crewNotizen, setCrewNotizen] = useState('')
  const [zuweisungen, setZuweisungen] = useState<ZuweisungMitDetails[]>([])
  const [showZuweisungDrawer, setShowZuweisungDrawer] = useState(false)
  const [deletingZuweisungId, setDeletingZuweisungId] = useState<string | null>(null)
  const [statusChanging, setStatusChanging] = useState(false)
  const [deletingAuftrag, setDeletingAuftrag] = useState(false)
  const [creatingAngebot, setCreatingAngebot] = useState(false)
  const [creatingRechnung, setCreatingRechnung] = useState(false)
  const [showRechnungNoAngebotConfirm, setShowRechnungNoAngebotConfirm] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const a = await getAuftrag(id)
      if (!a) { navigate('/auftraege'); return }
      setAuftrag(a)
      setNotizen(a.notizen ?? '')
      setCrewNotizen(a.crew_notizen ?? '')
      const [ang, re, zuw] = await Promise.all([
        listAngebote(id),
        supabase.from('rechnungen').select('*').eq('auftrag_id', id).order('rechnungsdatum', { ascending: false }).then(r => r.data ?? []),
        listZuweisungenForAuftrag(id),
      ])
      setZuweisungen(zuw)
      setAngebote(ang)
      setRechnungen(re as Rechnung[])
    } catch (err: unknown) { toast.error((err as Error).message) }
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  async function handleStatusChange(newStatus: AuftragStatus) {
    if (!auftrag) return
    setShowStatusMenu(false)
    if (DESTRUCTIVE_TRANSITIONS.includes(newStatus)) {
      setShowStatusConfirm(newStatus)
      return
    }
    await doStatusChange(newStatus)
  }

  async function doStatusChange(newStatus: AuftragStatus) {
    if (!auftrag) return
    setStatusChanging(true)
    try {
      const updated = await updateAuftragStatus(auftrag.id, newStatus)
      setAuftrag(a => a ? { ...a, ...updated } : a)
      toast.success(`Status auf "${auftragStatusLabel(newStatus)}" geändert.`)
    } catch (err: unknown) { toast.error((err as Error).message) }
    setStatusChanging(false)
    setShowStatusConfirm(null)
  }

  async function saveNotizen() {
    if (!auftrag) return
    setSavingNotizen(true)
    try { await updateAuftrag(auftrag.id, { notizen }); toast.success('Notizen gespeichert.') }
    catch (err: unknown) { toast.error((err as Error).message) }
    setSavingNotizen(false)
    setEditingNotizen(false)
  }

  async function saveCrewNotizen() {
    if (!auftrag) return
    try { await updateAuftrag(auftrag.id, { crew_notizen: crewNotizen }) }
    catch (err: unknown) { toast.error((err as Error).message) }
    setEditingCrewNotizen(false)
  }

  async function handleDeleteZuweisung(zuweisungId: string) {
    setDeletingZuweisungId(null)
    try {
      await deleteZuweisung(zuweisungId)
      setZuweisungen(prev => prev.filter(z => z.id !== zuweisungId))
      toast.success('Zuweisung gelöscht.')
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  async function handleDelete() {
    if (!auftrag) return
    setDeletingAuftrag(true)
    try {
      await deleteAuftrag(auftrag.id)
      toast.success('Auftrag gelöscht.')
      navigate('/auftraege')
    } catch (err: unknown) { toast.error((err as Error).message) }
    setDeletingAuftrag(false)
  }

  async function handleCreateRechnung(skipAngebotCheck = false) {
    if (!auftrag || !betrieb) return

    const angenommenes = angebote.find(a => a.status === 'angenommen')
    if (!angenommenes && !skipAngebotCheck) {
      setShowRechnungNoAngebotConfirm(true)
      return
    }

    setCreatingRechnung(true)
    try {
      const today = new Date()
      const rechnungsdatum = today.toISOString().slice(0, 10)
      const zahlungsziel = betrieb.zahlungsziel_tage ?? 14
      const faelligDate = new Date(today)
      faelligDate.setDate(faelligDate.getDate() + zahlungsziel)
      const faellig_am = faelligDate.toISOString().slice(0, 10)

      const netto = angenommenes ? Number(angenommenes.netto_betrag) : 0
      const mwst_satz = angenommenes ? Number(angenommenes.mwst_satz) : (betrieb.mwst_satz_default ?? 19)
      const mwst_betrag = angenommenes ? Number(angenommenes.mwst_betrag) : 0
      const brutto_betrag = angenommenes ? Number(angenommenes.brutto_betrag) : 0

      const { data: rechnung, error: rErr } = await supabase
        .from('rechnungen')
        .insert({
          betrieb_id: betrieb.id,
          kunde_id: auftrag.kunde_id,
          auftrag_id: auftrag.id,
          rechnungsdatum,
          faellig_am,
          status: 'offen',
          quelle: 'auftrag',
          netto_betrag: netto,
          mwst_satz,
          mwst_betrag,
          brutto_betrag,
        })
        .select()
        .single()

      if (rErr || !rechnung) throw new Error(rErr?.message || 'Rechnung konnte nicht erstellt werden.')

      // Copy positions from accepted angebot if present
      if (angenommenes) {
        const { data: angPos } = await supabase
          .from('angebot_positionen')
          .select('*')
          .eq('angebot_id', angenommenes.id)
          .order('position_nr', { ascending: true })

        if (angPos?.length) {
          const posPayload = angPos.map(p => ({
            rechnung_id: rechnung.id,
            position_nr: p.position_nr,
            beschreibung: p.beschreibung,
            menge: Number(p.menge),
            einheit: p.einheit,
            einzelpreis: Number(p.einzelpreis),
            gesamt: Number(p.gesamt),
          }))
          const { error: posErr } = await supabase.from('positionen').insert(posPayload)
          if (posErr) throw new Error(`Positionen konnten nicht kopiert werden: ${posErr.message}`)
        }
      }

      toast.success(`Rechnung ${rechnung.rechnung_nr} erstellt.`)
      navigate(`/rechnungen/${rechnung.id}`)
    } catch (err: unknown) { toast.error((err as Error).message) }
    setCreatingRechnung(false)
    setShowRechnungNoAngebotConfirm(false)
  }

  async function handleNeuesAngebot() {
    if (!auftrag || !betrieb) return
    setCreatingAngebot(true)
    try {
      const angebot = await createAngebot(betrieb.id, auftrag.id, {
        titel: `Angebot zu ${auftrag.titel}`,
        mwst_satz: betrieb.mwst_satz_default ?? 19,
      })
      navigate(`/auftraege/${auftrag.id}/angebote/${angebot.id}`)
    } catch (err: unknown) { toast.error((err as Error).message) }
    setCreatingAngebot(false)
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (!auftrag) return null

  const allowedNext = ALLOWED_TRANSITIONS[auftrag.status]

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", maxWidth: 1100, margin: '0 auto' }}>
      {/* Breadcrumb */}
      <button onClick={() => navigate('/auftraege')} style={{ ...btnGhostStyle, marginBottom: 16 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
        <ArrowLeft size={14} /> Aufträge
      </button>

      {/* Top header bar */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12, color: C.muted, fontFamily: "'JetBrains Mono',monospace", marginBottom: 4 }}>{auftrag.auftrag_nr}</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: C.text, margin: 0 }}>{auftrag.titel}</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Status pill + dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowStatusMenu(m => !m)}
              disabled={statusChanging}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'transparent', border: `1px solid ${C.border}`, borderRadius: R + 12,
                padding: '6px 12px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif",
              }}
            >
              <AuftragStatusBadge status={auftrag.status} size="md" />
              <ChevronDown size={14} style={{ color: C.muted }} />
            </button>
            {showStatusMenu && (
              <div style={{
                position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 100,
                background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
                minWidth: 180, boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              }}>
                <div style={{ padding: '6px 12px', fontSize: 10, color: C.muted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: `1px solid ${C.border}` }}>
                  Status ändern
                </div>
                {allowedNext.map(s => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '9px 12px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                  >
                    <AuftragStatusBadge status={s} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Kebab */}
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowKebab(m => !m)} style={{ ...btnGhostStyle, padding: '8px 10px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              <MoreVertical size={16} />
            </button>
            {showKebab && (
              <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 100, background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, minWidth: 160, boxShadow: '0 8px 24px rgba(0,0,0,0.3)' }}>
                {[
                  { label: 'Bearbeiten', action: () => { setShowKebab(false); setShowEditForm(true) } },
                  { label: 'Löschen', action: () => { setShowKebab(false); setShowDeleteConfirm(true) }, danger: true },
                ].map(item => (
                  <button key={item.label} onClick={item.action}
                    style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '10px 14px', fontSize: 13, color: item.danger ? C.red : C.text, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}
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
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, alignItems: 'start' }}>
        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Kunde card */}
          <div style={card()}>
            <h3 style={sectionTitle}>Kunde</h3>
            <Link to={`/kunden/${auftrag.kunde_id}`} style={{ textDecoration: 'none' }}>
              <div style={{ fontWeight: 600, fontSize: 15, color: C.green }}>{auftrag.kunden?.firmenname ?? '—'}</div>
            </Link>
            {auftrag.kunden?.ansprechpartner && <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{auftrag.kunden.ansprechpartner}</div>}
            {auftrag.kunden?.email && <div style={{ fontSize: 13, color: C.muted }}>{auftrag.kunden.email}</div>}
            {auftrag.kunden?.telefon && <div style={{ fontSize: 13, color: C.muted }}>{auftrag.kunden.telefon}</div>}
          </div>

          {/* Auftragsdetails card */}
          <div style={card()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={sectionTitle}>Auftragsdetails</h3>
              <button onClick={() => setShowEditForm(true)} style={{ ...btnGhostStyle, padding: '4px 10px', fontSize: 12 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
                Bearbeiten
              </button>
            </div>
            {auftrag.beschreibung && <DetailRow label="Beschreibung" value={auftrag.beschreibung} multiline />}
            {auftrag.einsatzadresse && <DetailRow label="Einsatzadresse" value={auftrag.einsatzadresse} multiline />}
            {auftrag.leistungsumfang && <DetailRow label="Leistungsumfang" value={auftrag.leistungsumfang} multiline />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 8 }}>
              {auftrag.geschaetzte_dauer_stunden != null && <DetailRow label="Geschätzte Dauer" value={`${auftrag.geschaetzte_dauer_stunden} Std.`} />}
              {auftrag.preistyp && <DetailRow label="Preistyp" value={auftrag.preistyp === 'festpreis' ? 'Festpreis' : 'Stundenlohn'} />}
              {auftrag.vereinbarter_preis != null && <DetailRow label="Vereinbarter Preis" value={fmtEUR(auftrag.vereinbarter_preis)} />}
            </div>
          </div>

          {/* Angebote card */}
          <div style={card()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={sectionTitle}>Angebote ({angebote.length})</h3>
              <button
                onClick={handleNeuesAngebot}
                disabled={creatingAngebot}
                style={{ ...btn(), padding: '6px 12px', fontSize: 12, opacity: creatingAngebot ? 0.6 : 1 }}
                onMouseEnter={btnHover}
                onMouseLeave={btnLeave}
              >
                <Plus size={13} /> Neues Angebot
              </button>
            </div>
            {angebote.length === 0 ? (
              <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>Noch keine Angebote.</p>
            ) : (
              angebote.map(a => (
                <Link key={a.id} to={`/auftraege/${auftrag.id}/angebote/${a.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderTop: `1px solid ${C.border}` }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <div>
                      <span style={{ fontSize: 11, color: C.muted, marginRight: 8, fontFamily: "'JetBrains Mono',monospace" }}>{a.angebot_nr}</span>
                      <span style={{ fontWeight: 600, color: C.text, fontSize: 13 }}>{a.titel}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13, color: C.text }}>{fmtEUR(a.brutto_betrag)}</span>
                      <AngebotStatusBadge status={a.status} />
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Rechnungen card */}
          <div style={card()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={sectionTitle}>Rechnungen ({rechnungen.length})</h3>
              <button
                onClick={() => handleCreateRechnung()}
                disabled={creatingRechnung}
                style={{ ...btn(), padding: '6px 12px', fontSize: 12, opacity: creatingRechnung ? 0.6 : 1 }}
                onMouseEnter={btnHover}
                onMouseLeave={btnLeave}
              >
                <Plus size={13} /> Rechnung erstellen
              </button>
            </div>
            {rechnungen.length === 0 ? (
              <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>Noch keine Rechnungen.</p>
            ) : (
              rechnungen.map(r => (
                <Link key={r.id} to={`/rechnungen/${r.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderTop: `1px solid ${C.border}` }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <div>
                      <span style={{ fontWeight: 600, color: C.text, fontSize: 13 }}>{r.rechnung_nr}</span>
                      <span style={{ fontSize: 12, color: C.muted, marginLeft: 8 }}>{fmtDate(r.rechnungsdatum)}</span>
                    </div>
                    <span style={{ color: C.text, fontSize: 13 }}>{fmtEUR(r.brutto_betrag)}</span>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Dokumente card */}
          <DokumenteCard auftragId={auftrag.id} />

          {/* Notizen card */}
          <div style={card()}>
            <h3 style={sectionTitle}>Notizen</h3>
            {editingNotizen ? (
              <>
                <textarea
                  autoFocus
                  value={notizen}
                  onChange={e => setNotizen(e.target.value)}
                  rows={5}
                  style={{ ...inputStyle, resize: 'vertical', marginBottom: 8 }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={saveNotizen} style={{ ...btn(), padding: '7px 14px', fontSize: 12, opacity: savingNotizen ? 0.6 : 1 }} onMouseEnter={btnHover} onMouseLeave={btnLeave} disabled={savingNotizen}>
                    {savingNotizen ? 'Speichern…' : 'Speichern'}
                  </button>
                  <button onClick={() => setEditingNotizen(false)} style={{ ...btnGhostStyle, padding: '7px 12px', fontSize: 12 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
                    Abbrechen
                  </button>
                </div>
              </>
            ) : (
              <div onClick={() => setEditingNotizen(true)} style={{ cursor: 'text', minHeight: 40 }}>
                {notizen ? (
                  <p style={{ color: C.text, fontSize: 14, lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line' }}>{notizen}</p>
                ) : (
                  <p style={{ color: C.grey, fontSize: 13, margin: 0 }}>Hier klicken um Notizen hinzuzufügen…</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Timeline card */}
          <div style={card()}>
            <h3 style={sectionTitle}>Timeline</h3>
            <TimelineItem date={auftrag.created_at} label="Auftrag erstellt" />
            {angebote.map(a => a.versendet_am && (
              <TimelineItem key={`vs-${a.id}`} date={a.versendet_am} label={`Angebot ${a.angebot_nr} versendet`} />
            ))}
            {angebote.map(a => a.angenommen_am && (
              <TimelineItem key={`an-${a.id}`} date={a.angenommen_am} label={`Angebot ${a.angebot_nr} angenommen`} />
            ))}
            <TimelineItem date={auftrag.updated_at} label="Zuletzt aktualisiert" />
          </div>

          {/* Zuweisungen card */}
          <div style={card()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={sectionTitle}>Zuweisungen ({zuweisungen.length})</h3>
              <button
                onClick={() => setShowZuweisungDrawer(true)}
                style={{ ...btn(), padding: '5px 12px', fontSize: 12 }}
                onMouseEnter={btnHover}
                onMouseLeave={btnLeave}
              >
                <Plus size={12} /> Zuweisung hinzufügen
              </button>
            </div>
            {zuweisungen.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <p style={{ color: C.muted, fontSize: 13, margin: '0 0 12px' }}>
                  Noch keine Zuweisungen. Plane die Crew für diesen Auftrag.
                </p>
                <button onClick={() => setShowZuweisungDrawer(true)} style={{ ...btn(), padding: '7px 14px', fontSize: 13 }} onMouseEnter={btnHover} onMouseLeave={btnLeave}>
                  <Plus size={13} /> Zuweisung hinzufügen
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {zuweisungen.map(z => (
                  <div key={z.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: C.surface2, borderRadius: R }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: z.mitarbeiter?.farbe ?? '#6366f1', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
                        {z.mitarbeiter?.vorname} {z.mitarbeiter?.nachname}
                      </div>
                      <div style={{ fontSize: 11, color: C.muted }}>
                        {fmtDate(z.start_date)} – {fmtDate(z.end_date)}
                        {z.notizen && ` · ${z.notizen}`}
                      </div>
                    </div>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                      color: z.status === 'bestaetigt' ? C.green : z.status === 'storniert' ? C.red : '#818cf8',
                      background: z.status === 'bestaetigt' ? 'rgba(17,185,129,0.15)' : z.status === 'storniert' ? 'rgba(239,68,68,0.15)' : 'rgba(99,102,241,0.15)',
                    }}>
                      {z.status === 'geplant' ? 'Geplant' : z.status === 'bestaetigt' ? 'Bestätigt' : z.status === 'abgeschlossen' ? 'Abgeschlossen' : 'Storniert'}
                    </span>
                    <button
                      onClick={() => setDeletingZuweisungId(z.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: 4, borderRadius: 4, display: 'flex' }}
                      onMouseEnter={e => (e.currentTarget.style.color = C.red)}
                      onMouseLeave={e => (e.currentTarget.style.color = C.muted)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Crew-Notizen card */}
          <div style={card()}>
            <h3 style={sectionTitle}>Crew-Notizen</h3>
            {editingCrewNotizen ? (
              <>
                <textarea
                  autoFocus
                  value={crewNotizen}
                  onChange={e => setCrewNotizen(e.target.value)}
                  onBlur={saveCrewNotizen}
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical', marginBottom: 6 }}
                />
                <div style={{ fontSize: 11, color: C.muted }}>Klick außerhalb zum Speichern</div>
              </>
            ) : (
              <div onClick={() => setEditingCrewNotizen(true)} style={{ cursor: 'text', minHeight: 32 }}>
                {crewNotizen ? (
                  <p style={{ color: C.text, fontSize: 14, margin: 0, lineHeight: 1.6, whiteSpace: 'pre-line' }}>{crewNotizen}</p>
                ) : (
                  <p style={{ color: C.grey, fontSize: 13, margin: 0 }}>Hier klicken…</p>
                )}
              </div>
            )}
            <div style={{ fontSize: 11, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>
              Freie Notizen zur Crew, z.B. Projektleitung, Besonderheiten. Formelle Zuweisungen oben.
            </div>
          </div>
        </div>
      </div>

      {/* Zuweisungen drawer */}
      {showZuweisungDrawer && (
        <ZuweisungDrawer
          preselectedAuftragId={auftrag.id}
          onSaved={async () => {
            setShowZuweisungDrawer(false)
            const zuw = await listZuweisungenForAuftrag(auftrag.id)
            setZuweisungen(zuw)
            // Refresh auftrag status (DB trigger may have promoted it)
            const a = await getAuftrag(auftrag.id)
            if (a) setAuftrag(a)
          }}
          onClose={() => setShowZuweisungDrawer(false)}
        />
      )}

      {deletingZuweisungId && (
        <ConfirmModal
          title="Zuweisung löschen"
          message="Diese Zuweisung unwiderruflich löschen?"
          confirmLabel="Löschen"
          destructive
          loading={false}
          onConfirm={() => handleDeleteZuweisung(deletingZuweisungId)}
          onCancel={() => setDeletingZuweisungId(null)}
        />
      )}

      {/* Modals */}
      {showEditForm && (
        <AuftragForm
          existing={auftrag}
          onSaved={a => { setAuftrag(prev => prev ? { ...prev, ...a } : prev); setShowEditForm(false) }}
          onClose={() => setShowEditForm(false)}
        />
      )}

      {showDeleteConfirm && (
        <ConfirmModal
          title="Auftrag löschen"
          message={`Auftrag "${auftrag.titel}" unwiderruflich löschen?`}
          confirmLabel="Löschen"
          destructive
          loading={deletingAuftrag}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {showStatusConfirm && (
        <ConfirmModal
          title="Status ändern"
          message={`Auftrag auf "${auftragStatusLabel(showStatusConfirm)}" setzen?`}
          confirmLabel="Ja, ändern"
          destructive={showStatusConfirm === 'storniert'}
          loading={statusChanging}
          onConfirm={() => doStatusChange(showStatusConfirm)}
          onCancel={() => setShowStatusConfirm(null)}
        />
      )}

      {showRechnungNoAngebotConfirm && (
        <ConfirmModal
          title="Rechnung ohne Angebot erstellen?"
          message="Für diesen Auftrag gibt es kein angenommenes Angebot. Die Rechnung wird ohne Positionen erstellt und muss manuell befüllt werden."
          confirmLabel="Trotzdem erstellen"
          loading={creatingRechnung}
          onConfirm={() => handleCreateRechnung(true)}
          onCancel={() => setShowRechnungNoAngebotConfirm(false)}
        />
      )}
    </div>
  )
}

const sectionTitle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase',
  letterSpacing: '0.06em', marginBottom: 10, margin: '0 0 10px',
}

function DetailRow({ label, value, multiline = false }: { label: string; value: string | null | undefined; multiline?: boolean }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <span style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>{label}: </span>
      <span style={{ fontSize: 13, color: value ? C.text : C.grey, whiteSpace: multiline ? 'pre-line' : undefined }}>
        {value || '—'}
      </span>
    </div>
  )
}

function TimelineItem({ date, label }: { date: string; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '6px 0', borderBottom: `1px solid ${C.border}` }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: C.green, flexShrink: 0, marginTop: 5 }} />
      <div>
        <div style={{ fontSize: 12, color: C.text }}>{label}</div>
        <div style={{ fontSize: 11, color: C.muted }}>{fmtDate(date)}</div>
      </div>
    </div>
  )
}
