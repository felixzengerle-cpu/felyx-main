import { useEffect, useState, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  DndContext, DragEndEvent, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, Plus, Trash2, GripVertical, Loader2, FileDown, RotateCcw } from 'lucide-react'
import {
  C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave,
  card, fmtEUR, inputStyle, labelStyle,
} from '../../tokens'
import {
  getAngebotMitPositionen, updateAngebot, updateAngebotStatus,
  upsertPosition, deletePosition, reorderPositionen,
} from '../../lib/angebote'
import { AngebotStatusBadge } from '../../components/AngebotStatusBadge'
import { ConfirmModal } from '../../components/ConfirmModal'
import { useToast } from '../../components/Toast'
import { useBetrieb } from '../../context/BetriebContext'
import { validateBetriebForPdf } from '../../lib/validateBetriebForPdf'
import { getAngebotPdfData, getLogoSignedUrl, generateAndStorePdf, getExistingPdfUrl } from '../../lib/angebotPdf'
import type { AngebotMitPositionen } from '../../lib/angebote'
import type { AngebotPosition, AngebotStatus } from '../../types/db'

interface EditablePosition {
  id?: string
  position_nr: number
  beschreibung: string
  menge: string
  einheit: string
  einzelpreis: string
  gesamt?: number // from DB (read-only)
  isNew?: boolean
}

function toEditable(p: AngebotPosition): EditablePosition {
  return {
    id: p.id,
    position_nr: p.position_nr,
    beschreibung: p.beschreibung,
    menge: p.menge.toString(),
    einheit: p.einheit,
    einzelpreis: p.einzelpreis.toString(),
    gesamt: p.gesamt,
  }
}

function displayGesamt(pos: EditablePosition): number {
  return (parseFloat(pos.menge) || 0) * (parseFloat(pos.einzelpreis) || 0)
}

// ── Sortable position row ──────────────────────────────────────────────────────
function PositionRow({
  pos, idx, onChange, onDelete, saving,
}: {
  pos: EditablePosition
  idx: number
  onChange: (idx: number, field: keyof EditablePosition, val: string) => void
  onDelete: (idx: number) => void
  saving: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: pos.id ?? `new-${idx}` })
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    display: 'grid', gridTemplateColumns: '24px 40px 1fr 80px 80px 80px 80px 32px',
    gap: 6, alignItems: 'center', padding: '6px 0', borderBottom: `1px solid ${C.border}`,
  }
  const cellInput: React.CSSProperties = { ...inputStyle, padding: '6px 8px', fontSize: 13 }

  return (
    <div ref={setNodeRef} style={style}>
      <div {...listeners} {...attributes} style={{ cursor: 'grab', color: C.muted, display: 'flex', alignItems: 'center' }}>
        <GripVertical size={14} />
      </div>
      <div style={{ textAlign: 'center', fontSize: 12, color: C.muted, fontFamily: "'JetBrains Mono',monospace" }}>{idx + 1}</div>
      <input value={pos.beschreibung} onChange={e => onChange(idx, 'beschreibung', e.target.value)} style={cellInput} placeholder="Beschreibung" />
      <input value={pos.menge} onChange={e => onChange(idx, 'menge', e.target.value)} style={{ ...cellInput, textAlign: 'right' }} type="number" min="0" step="0.01" placeholder="Menge" />
      <input value={pos.einheit} onChange={e => onChange(idx, 'einheit', e.target.value)} style={cellInput} placeholder="Stk" />
      <input value={pos.einzelpreis} onChange={e => onChange(idx, 'einzelpreis', e.target.value)} style={{ ...cellInput, textAlign: 'right' }} type="number" min="0" step="0.01" placeholder="0,00" />
      <div style={{ textAlign: 'right', fontSize: 13, color: C.text, fontFamily: "'JetBrains Mono',monospace", padding: '0 4px' }}>
        {fmtEUR(displayGesamt(pos))}
      </div>
      <button onClick={() => onDelete(idx)} style={{ background: 'none', border: 'none', cursor: saving ? 'default' : 'pointer', color: C.red, display: 'flex', alignItems: 'center' }} disabled={saving}>
        <Trash2 size={14} />
      </button>
    </div>
  )
}

export default function AngebotBuilder() {
  const { auftragId, angebotId } = useParams<{ auftragId: string; angebotId: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const { betrieb } = useBetrieb()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const [angebot, setAngebot] = useState<AngebotMitPositionen | null>(null)
  const [loading, setLoading] = useState(true)
  const [positions, setPositions] = useState<EditablePosition[]>([])
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [pdfStoragePath, setPdfStoragePath] = useState<string | null>(null)
  const [showConfirm, setShowConfirm] = useState<{ action: string; label: string } | null>(null)

  // Header form fields
  const [titel, setTitel] = useState('')
  const [gueltigBis, setGueltigBis] = useState('')
  const [mwstSatz, setMwstSatz] = useState('19')
  const [notizen, setNotizen] = useState('')

  // Live totals — computed from current (possibly unsaved) positions and mwst
  const liveTotals = useMemo(() => {
    const netto = positions.reduce((sum, p) => sum + displayGesamt(p), 0)
    const mwst = parseFloat(mwstSatz) || 0
    const mwstBetrag = Math.round(netto * mwst) / 100
    return { netto, mwstBetrag, brutto: netto + mwstBetrag, mwst }
  }, [positions, mwstSatz])

  const load = useCallback(async () => {
    if (!angebotId) return
    setLoading(true)
    try {
      const a = await getAngebotMitPositionen(angebotId)
      if (!a) return
      setAngebot(a)
      setTitel(a.titel)
      setGueltigBis(a.gueltig_bis ?? '')
      setMwstSatz(a.mwst_satz.toString())
      setNotizen(a.notizen ?? '')
      setPositions(a.angebot_positionen.map(toEditable))
      setDirty(false)
      setPdfStoragePath(a.pdf_storage_path ?? null)
    } catch (err: unknown) { toast.error((err as Error).message) }
    setLoading(false)
  }, [angebotId])

  useEffect(() => { load() }, [load])

  async function handleSave() {
    if (!angebot) return
    setSaving(true)
    try {
      // 1. Update angebot header
      await updateAngebot(angebot.id, {
        titel: titel.trim() || angebot.titel,
        gueltig_bis: gueltigBis || null,
        mwst_satz: parseFloat(mwstSatz) || 19,
        notizen: notizen || null,
      })

      // 2. Save positions — upsert each row (never set gesamt)
      for (let i = 0; i < positions.length; i++) {
        const p = positions[i]
        await upsertPosition(angebot.id, {
          id: p.id,
          position_nr: i + 1,
          beschreibung: p.beschreibung,
          menge: parseFloat(p.menge) || 0,
          einheit: p.einheit || 'Stk',
          einzelpreis: parseFloat(p.einzelpreis) || 0,
        })
      }

      // 3. Refetch to get DB-calculated totals and clear dirty state
      await load()
      setDirty(false)
      toast.success('Angebot gespeichert.')
    } catch (err: unknown) { toast.error((err as Error).message) }
    setSaving(false)
  }

  async function handleStatusChange(newStatus: AngebotStatus) {
    if (!angebot) return
    setSaving(true)
    try {
      await updateAngebotStatus(angebot.id, newStatus)
      await load()
      if (newStatus === 'angenommen') {
        toast.success('Angebot angenommen. Auftragsstatus und vereinbarter Preis wurden aktualisiert.')
      } else {
        toast.success(`Status auf "${newStatus}" geändert.`)
      }
    } catch (err: unknown) { toast.error((err as Error).message) }
    setSaving(false)
    setShowConfirm(null)
  }

  async function handleDeletePosition(idx: number) {
    const pos = positions[idx]
    if (pos.id) {
      try { await deletePosition(pos.id) } catch (err: unknown) { toast.error((err as Error).message); return }
    }
    setPositions(prev => {
      const next = prev.filter((_, i) => i !== idx)
      return next.map((p, i) => ({ ...p, position_nr: i + 1 }))
    })
    if (pos.id) await load() // Refetch totals
  }

  function handlePositionChange(idx: number, field: keyof EditablePosition, val: string) {
    setPositions(prev => prev.map((p, i) => i === idx ? { ...p, [field]: val } : p))
    setDirty(true)
  }

  function addPosition() {
    setDirty(true)
    setPositions(prev => [...prev, {
      position_nr: prev.length + 1,
      beschreibung: '', menge: '1', einheit: 'Stk', einzelpreis: '0', isNew: true,
    }])
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = positions.map(p => p.id ?? `new-${positions.indexOf(p)}`)
    const oldIdx = ids.indexOf(String(active.id))
    const newIdx = ids.indexOf(String(over.id))
    if (oldIdx === -1 || newIdx === -1) return
    const reordered = arrayMove(positions, oldIdx, newIdx).map((p, i) => ({ ...p, position_nr: i + 1 }))
    setPositions(reordered)
    // Persist position_nr updates for saved rows
    const savedRows = reordered.filter(p => p.id).map(p => ({ id: p.id!, position_nr: p.position_nr }))
    if (savedRows.length) await reorderPositionen(savedRows)
  }

  async function handleGeneratePdf() {
    if (!angebot) return

    if (positions.length === 0) {
      toast.error('Füge mindestens eine Position hinzu.')
      return
    }
    if (dirty) {
      toast.error('Speichere das Angebot zuerst, bevor du ein PDF erzeugst.')
      return
    }

    const validation = validateBetriebForPdf(betrieb)
    if (!validation.ok) {
      toast.error(`Firmendaten unvollständig: ${validation.missing.join(', ')}. Bitte unter Einstellungen → Firmenstammdaten ergänzen.`)
      navigate('/einstellungen/firma')
      return
    }

    setGeneratingPdf(true)
    try {
      const pdfData = await getAngebotPdfData(angebot.id)
      if (betrieb?.logo_storage_path) {
        pdfData.logoDataUrl = await getLogoSignedUrl(betrieb.logo_storage_path)
      }
      const result = await generateAndStorePdf(pdfData)
      setPdfStoragePath(result.pdfStoragePath)

      window.open(result.signedUrl, '_blank', 'noopener,noreferrer')
      toast.success(`PDF erzeugt: ${result.filename}`)
    } catch (err: unknown) {
      console.error(err)
      toast.error((err as Error).message || 'PDF-Erstellung fehlgeschlagen.')
    }
    setGeneratingPdf(false)
  }

  async function handleRedownloadPdf() {
    if (!pdfStoragePath) return
    try {
      const url = await getExistingPdfUrl(pdfStoragePath)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
  }

  if (loading || !angebot) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  const isEntwurf = angebot.status === 'entwurf'
  const isVersendet = angebot.status === 'versendet'
  const hasPositions = positions.length > 0

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", maxWidth: 900, margin: '0 auto' }}>
      {/* Breadcrumb */}
      <button onClick={() => navigate(`/auftraege/${auftragId}`)} style={{ ...btnGhostStyle, marginBottom: 16 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
        <ArrowLeft size={14} /> Zurück zum Auftrag
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12, color: C.muted, fontFamily: "'JetBrains Mono',monospace", marginBottom: 4 }}>{angebot.angebot_nr}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: 0 }}>{angebot.titel}</h1>
            <AngebotStatusBadge status={angebot.status} size="md" />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {/* Save */}
          {isEntwurf && (
            <button onClick={handleSave} disabled={saving} style={{ ...btn(), opacity: saving ? 0.6 : 1 }} onMouseEnter={btnHover} onMouseLeave={btnLeave}>
              {saving ? 'Speichern…' : 'Speichern'}
            </button>
          )}

          {/* Mark as sent */}
          {isEntwurf && (
            <button
              onClick={() => { if (!hasPositions) { toast.error('Mindestens eine Position erforderlich.'); return } setShowConfirm({ action: 'versendet', label: 'Als versendet markieren' }) }}
              style={{ ...btnGhostStyle }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}
            >
              Als versendet markieren
            </button>
          )}

          {/* Accept */}
          {isVersendet && (
            <button
              onClick={() => setShowConfirm({ action: 'angenommen', label: 'Angebot annehmen' })}
              style={{ ...btn() }} onMouseEnter={btnHover} onMouseLeave={btnLeave}
            >
              Angebot annehmen
            </button>
          )}

          {/* Reject */}
          {isVersendet && (
            <button
              onClick={() => setShowConfirm({ action: 'abgelehnt', label: 'Angebot ablehnen' })}
              style={{ ...btnGhostStyle, color: C.red }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}
            >
              Angebot ablehnen
            </button>
          )}

          {/* PDF erzeugen */}
          <button
            onClick={handleGeneratePdf}
            disabled={generatingPdf}
            style={{ ...btnGhostStyle, opacity: generatingPdf ? 0.6 : 1 }}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
          >
            {generatingPdf
              ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Erzeugen…</>
              : <><FileDown size={13} /> PDF erzeugen</>}
          </button>

          {/* Re-download when a PDF already exists */}
          {pdfStoragePath && !generatingPdf && (
            <button
              onClick={handleRedownloadPdf}
              style={{ ...btnGhostStyle, fontSize: 11 }}
              onMouseEnter={btnGhostHover}
              onMouseLeave={btnGhostLeave}
              title="Letztes PDF erneut herunterladen"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Angebotsdaten */}
      <div style={{ ...card(), marginBottom: 16 }}>
        <h3 style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 14px' }}>Angebotsdaten</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
          <div>
            <label style={labelStyle}>Titel</label>
            <input value={titel} onChange={e => { setTitel(e.target.value); setDirty(true) }} style={inputStyle} disabled={!isEntwurf} />
          </div>
          <div>
            <label style={labelStyle}>Gültig bis</label>
            <input type="date" value={gueltigBis} onChange={e => { setGueltigBis(e.target.value); setDirty(true) }} style={inputStyle} disabled={!isEntwurf} />
          </div>
          <div>
            <label style={labelStyle}>MwSt.-Satz (%)</label>
            <input type="number" min="0" max="100" step="0.5" value={mwstSatz} onChange={e => { setMwstSatz(e.target.value); setDirty(true) }} style={inputStyle} disabled={!isEntwurf} />
          </div>
        </div>
        <div>
          <label style={labelStyle}>Notizen</label>
          <textarea value={notizen} onChange={e => { setNotizen(e.target.value); setDirty(true) }} rows={2} style={{ ...inputStyle, resize: 'vertical' }} disabled={!isEntwurf} />
        </div>
        {angebot.versendet_am && (
          <div style={{ fontSize: 12, color: C.muted, marginTop: 10 }}>Versendet am: {new Date(angebot.versendet_am).toLocaleDateString('de-DE')}</div>
        )}
        {angebot.angenommen_am && (
          <div style={{ fontSize: 12, color: C.green, marginTop: 4 }}>Angenommen am: {new Date(angebot.angenommen_am).toLocaleDateString('de-DE')}</div>
        )}
      </div>

      {/* Positionen */}
      <div style={{ ...card(), marginBottom: 16 }}>
        <h3 style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 14px' }}>Positionen</h3>

        {/* Table header */}
        <div style={{ display: 'grid', gridTemplateColumns: '24px 40px 1fr 80px 80px 80px 80px 32px', gap: 6, padding: '0 0 6px', borderBottom: `1px solid ${C.border}` }}>
          {['', 'Pos', 'Beschreibung', 'Menge', 'Einheit', 'Einzelpreis', 'Gesamt', ''].map((h, i) => (
            <div key={i} style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i >= 3 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={positions.map((p, i) => p.id ?? `new-${i}`)} strategy={verticalListSortingStrategy}>
            {positions.map((p, idx) => (
              <PositionRow key={p.id ?? `new-${idx}`} pos={p} idx={idx} onChange={handlePositionChange} onDelete={handleDeletePosition} saving={saving} />
            ))}
          </SortableContext>
        </DndContext>

        {positions.length === 0 && (
          <div style={{ textAlign: 'center', padding: '24px 0', color: C.muted, fontSize: 13 }}>
            Noch keine Positionen. Fügen Sie eine Position hinzu.
          </div>
        )}

        {isEntwurf && (
          <button onClick={addPosition} style={{ ...btnGhostStyle, marginTop: 10 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <Plus size={14} /> Position hinzufügen
          </button>
        )}
      </div>

      {/* Totals — live client-side, synced to DB after save */}
      <div style={{ ...card(), maxWidth: 320, marginLeft: 'auto' }}>
        {dirty && isEntwurf && (
          <div style={{ fontSize: 11, color: C.orange, fontWeight: 600, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            ● Nicht gespeichert
          </div>
        )}
        <TotalRow label="Netto" value={liveTotals.netto} muted />
        <TotalRow label={`MwSt. ${liveTotals.mwst}%`} value={liveTotals.mwstBetrag} muted />
        <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 8, paddingTop: 8 }}>
          <TotalRow label="Brutto" value={liveTotals.brutto} large />
        </div>
      </div>

      {/* Confirm modals */}
      {showConfirm && (
        <ConfirmModal
          title={showConfirm.label}
          message={
            showConfirm.action === 'angenommen'
              ? 'Nach dem Annehmen werden Auftragsstatus und vereinbarter Preis automatisch aktualisiert.'
              : showConfirm.action === 'abgelehnt'
              ? 'Das Angebot wird als abgelehnt markiert.'
              : 'Das Angebot wird als versendet markiert.'
          }
          confirmLabel={showConfirm.label}
          destructive={showConfirm.action === 'abgelehnt'}
          loading={saving}
          onConfirm={() => handleStatusChange(showConfirm.action as AngebotStatus)}
          onCancel={() => setShowConfirm(null)}
        />
      )}
    </div>
  )
}

function TotalRow({ label, value, muted = false, large = false }: { label: string; value: number; muted?: boolean; large?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' }}>
      <span style={{ fontSize: muted ? 12 : large ? 16 : 14, color: muted ? C.muted : C.text, fontWeight: large ? 700 : 400 }}>{label}</span>
      <span style={{ fontSize: muted ? 13 : large ? 18 : 15, fontWeight: large ? 700 : 600, color: large ? C.green : C.text, fontFamily: "'JetBrains Mono',monospace" }}>
        {fmtEUR(value)}
      </span>
    </div>
  )
}
