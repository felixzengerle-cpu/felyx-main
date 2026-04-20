import { useEffect, useState } from 'react'
import { X, Trash2, AlertTriangle } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, inputStyle, labelStyle } from '../../tokens'
import { listMitarbeiter, createAbwesenheit, updateAbwesenheit, deleteAbwesenheit, listZuweisungen } from '../../lib/planung'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import { ConfirmModal } from '../../components/ConfirmModal'
import type { Mitarbeiter, Abwesenheit, AbwesenheitTyp, AbwesenheitStatus } from '../../types/db'

const TYP_OPTIONS: { value: AbwesenheitTyp; label: string }[] = [
  { value: 'urlaub',      label: 'Urlaub' },
  { value: 'krank',       label: 'Krank' },
  { value: 'fortbildung', label: 'Fortbildung' },
  { value: 'sonstiges',   label: 'Sonstiges' },
]
const STATUS_OPTIONS: { value: AbwesenheitStatus; label: string }[] = [
  { value: 'genehmigt',  label: 'Genehmigt' },
  { value: 'beantragt',  label: 'Beantragt' },
  { value: 'abgelehnt',  label: 'Abgelehnt' },
]

interface Props {
  existing?: Abwesenheit
  preselectedMitarbeiterId?: string
  onSaved: () => void
  onClose: () => void
}

export function AbwesenheitDrawer({ existing, preselectedMitarbeiterId, onSaved, onClose }: Props) {
  const { betrieb } = useBetrieb()
  const toast = useToast()
  const today = new Date().toISOString().slice(0, 10)

  const [mitarbeiterList, setMitarbeiterList] = useState<Mitarbeiter[]>([])
  const [mitarbeiterId, setMitarbeiterId] = useState(existing?.mitarbeiter_id ?? preselectedMitarbeiterId ?? '')
  const [typ, setTyp] = useState<AbwesenheitTyp>(existing?.typ ?? 'urlaub')
  const [status, setStatus] = useState<AbwesenheitStatus>(existing?.status ?? 'genehmigt')
  const [startDate, setStartDate] = useState(existing?.start_date ?? today)
  const [endDate, setEndDate] = useState(existing?.end_date ?? today)
  const [notizen, setNotizen] = useState(existing?.notizen ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [conflictInfo, setConflictInfo] = useState<string | null>(null)

  useEffect(() => {
    listMitarbeiter({ aktiv: true }).then(setMitarbeiterList)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!betrieb || !mitarbeiterId) {
      toast.error('Bitte Mitarbeiter auswählen.')
      return
    }
    if (endDate < startDate) {
      toast.error('Enddatum muss nach dem Startdatum liegen.')
      return
    }
    setSaving(true)
    try {
      if (existing) {
        await updateAbwesenheit(existing.id, { mitarbeiter_id: mitarbeiterId, typ, status, start_date: startDate, end_date: endDate, notizen: notizen || null })
        toast.success('Abwesenheit aktualisiert.')
      } else {
        await createAbwesenheit(betrieb.id, { mitarbeiter_id: mitarbeiterId, typ, status, start_date: startDate, end_date: endDate, notizen: notizen || null })
        toast.success('Abwesenheit eingetragen.')

        // Check for overlapping assignments and warn
        const overlapping = await listZuweisungen({ startDate, endDate, mitarbeiterIds: [mitarbeiterId] })
        const active = overlapping.filter(z => z.status !== 'storniert')
        if (active.length > 0) {
          const m = mitarbeiterList.find(x => x.id === mitarbeiterId)
          const name = m ? `${m.vorname} ${m.nachname}` : 'Der Mitarbeiter'
          setConflictInfo(`Hinweis: ${name} hat in diesem Zeitraum ${active.length} Zuweisung${active.length > 1 ? 'en' : ''}, die jetzt einen Konflikt haben. Bitte Planung anpassen.`)
        }
      }
      onSaved()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setSaving(false)
  }

  async function handleDelete() {
    if (!existing) return
    setDeleting(true)
    try {
      await deleteAbwesenheit(existing.id)
      toast.success('Abwesenheit gelöscht.')
      onSaved()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setDeleting(false)
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.5)' }} />
      <div style={{
        position: 'fixed', right: 0, top: 0, bottom: 0, zIndex: 301,
        width: 480, background: C.surface, borderLeft: `1px solid ${C.border}`,
        display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 32px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.text }}>
            {existing ? 'Abwesenheit bearbeiten' : 'Abwesenheit eintragen'}
          </h2>
          <button onClick={onClose} style={{ ...btnGhostStyle, padding: '6px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label style={labelStyle}>Mitarbeiter *</label>
            <select value={mitarbeiterId} onChange={e => setMitarbeiterId(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
              <option value="">Mitarbeiter wählen…</option>
              {mitarbeiterList.map(m => (
                <option key={m.id} value={m.id}>{m.vorname} {m.nachname}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Typ *</label>
            <select value={typ} onChange={e => setTyp(e.target.value as AbwesenheitTyp)} style={{ ...inputStyle, cursor: 'pointer' }}>
              {TYP_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Von *</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Bis *</label>
              <input type="date" value={endDate} min={startDate} onChange={e => setEndDate(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value as AbwesenheitStatus)} style={{ ...inputStyle, cursor: 'pointer' }}>
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Notizen</label>
            <textarea value={notizen} onChange={e => setNotizen(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} placeholder="z.B. IHK-Kurs, Krankenhausaufenthalt…" />
          </div>
        </form>

        <div style={{ padding: '16px 24px', borderTop: `1px solid ${C.border}`, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {existing ? (
            <button onClick={() => setShowDeleteConfirm(true)} style={{ ...btnGhostStyle, color: C.red, borderColor: 'rgba(239,68,68,0.3)' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              <Trash2 size={14} /> Löschen
            </button>
          ) : <div />}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onClose} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>Abbrechen</button>
            <button onClick={handleSubmit as any} disabled={saving} style={{ ...btn(), opacity: saving ? 0.7 : 1 }} onMouseEnter={saving ? undefined : btnHover} onMouseLeave={saving ? undefined : btnLeave}>
              {saving ? 'Speichern…' : (existing ? 'Speichern' : 'Eintragen')}
            </button>
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <ConfirmModal
          title="Abwesenheit löschen"
          message="Diese Abwesenheit unwiderruflich löschen?"
          confirmLabel="Löschen"
          destructive
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {conflictInfo && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 500, maxWidth: 520, width: '90%' }}>
          <div style={{ background: C.surface2, border: `1px solid ${C.orange}`, borderRadius: R, padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
            <AlertTriangle size={18} style={{ color: C.orange, flexShrink: 0, marginTop: 1 }} />
            <div>
              <p style={{ margin: 0, fontSize: 13, color: C.text, lineHeight: 1.5 }}>{conflictInfo}</p>
              <button
                onClick={() => setConflictInfo(null)}
                style={{ marginTop: 8, fontSize: 12, color: C.muted, background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0 }}
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
