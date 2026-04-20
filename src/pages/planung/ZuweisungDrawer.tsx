import { useEffect, useState } from 'react'
import { X, Trash2, ChevronDown, AlertTriangle } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, inputStyle, labelStyle } from '../../tokens'
import { listMitarbeiter, createZuweisungenBulk, updateZuweisung, deleteZuweisung } from '../../lib/planung'
import { supabase } from '../../supabase'
import { checkAssignmentConflicts, formatConflictMessage } from '../../lib/conflicts'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import { ConfirmModal } from '../../components/ConfirmModal'
import type { Mitarbeiter, ZuweisungStatus } from '../../types/db'
import type { ZuweisungMitDetails } from '../../lib/planung'

const STATUS_OPTIONS: { value: ZuweisungStatus; label: string }[] = [
  { value: 'geplant',       label: 'Geplant' },
  { value: 'bestaetigt',    label: 'Bestätigt' },
  { value: 'abgeschlossen', label: 'Abgeschlossen' },
  { value: 'storniert',     label: 'Storniert' },
]

interface Auftrag {
  id: string
  auftrag_nr: string
  titel: string
}

interface Props {
  existing?: ZuweisungMitDetails
  preselectedAuftragId?: string
  preselectedMitarbeiterId?: string
  preselectedStartDate?: string
  onSaved: () => void
  onClose: () => void
}

export function ZuweisungDrawer({ existing, preselectedAuftragId, preselectedMitarbeiterId, preselectedStartDate, onSaved, onClose }: Props) {
  const { betrieb } = useBetrieb()
  const toast = useToast()
  const today = new Date().toISOString().slice(0, 10)

  const [auftraege, setAuftraege] = useState<Auftrag[]>([])
  const [mitarbeiterList, setMitarbeiterList] = useState<Mitarbeiter[]>([])
  const [auftragId, setAuftragId] = useState(existing?.auftrag_id ?? preselectedAuftragId ?? '')
  const [auftragSearch, setAuftragSearch] = useState('')
  const [showAuftragDropdown, setShowAuftragDropdown] = useState(false)
  const [selectedMitarbeiterIds, setSelectedMitarbeiterIds] = useState<string[]>(
    existing?.mitarbeiter_id ? [existing.mitarbeiter_id] : (preselectedMitarbeiterId ? [preselectedMitarbeiterId] : [])
  )
  const [startDate, setStartDate] = useState(existing?.start_date ?? preselectedStartDate ?? today)
  const [endDate, setEndDate] = useState(existing?.end_date ?? preselectedStartDate ?? today)
  const [status, setStatus] = useState<ZuweisungStatus>(existing?.status ?? 'geplant')
  const [notizen, setNotizen] = useState(existing?.notizen ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [conflictWarning, setConflictWarning] = useState<string[]>([])
  const [showConflictConfirm, setShowConflictConfirm] = useState(false)
  const [pendingSave, setPendingSave] = useState(false)

  useEffect(() => {
    if (!betrieb) return
    Promise.all([
      supabase.from('auftraege').select('id,auftrag_nr,titel').eq('betrieb_id', betrieb.id).order('updated_at', { ascending: false }).then(r => r.data ?? []),
      listMitarbeiter({ aktiv: true }),
    ]).then(([a, m]) => {
      setAuftraege(a as Auftrag[])
      setMitarbeiterList(m)
    })
  }, [betrieb])

  const selectedAuftrag = auftraege.find(a => a.id === auftragId)
  const filteredAuftraege = auftraege.filter(a =>
    `${a.auftrag_nr} ${a.titel}`.toLowerCase().includes(auftragSearch.toLowerCase())
  )

  function toggleMitarbeiter(id: string) {
    if (existing) return // edit mode: single select
    setSelectedMitarbeiterIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function checkConflicts(): Promise<string[]> {
    const warnings: string[] = []
    const idsToCheck = existing
      ? [existing.mitarbeiter_id]
      : selectedMitarbeiterIds
    for (const mid of idsToCheck) {
      const m = mitarbeiterList.find(x => x.id === mid)
      const name = m ? `${m.vorname} ${m.nachname}` : 'Unbekannt'
      const result = await checkAssignmentConflicts({
        mitarbeiterId: mid,
        startDate,
        endDate,
        excludeZuweisungId: existing?.id,
      })
      if (result.overlappingAssignments.length > 0 || result.overlappingAbsences.length > 0) {
        warnings.push(formatConflictMessage(name, result))
      }
    }
    return warnings
  }

  async function doSave() {
    if (!betrieb || !auftragId) return
    setSaving(true)
    try {
      if (existing) {
        await updateZuweisung(existing.id, { auftrag_id: auftragId, start_date: startDate, end_date: endDate, status, notizen: notizen || null })
        toast.success('Zuweisung aktualisiert.')
      } else {
        const payloads = selectedMitarbeiterIds.map(mid => ({
          auftrag_id: auftragId,
          mitarbeiter_id: mid,
          start_date: startDate,
          end_date: endDate,
          status,
          notizen: notizen || null,
        }))
        await createZuweisungenBulk(betrieb.id, payloads)
        const count = selectedMitarbeiterIds.length
        toast.success(count === 1 ? 'Zuweisung erstellt.' : `${count} Zuweisungen erstellt.`)
      }
      onSaved()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setSaving(false)
    setPendingSave(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!auftragId || selectedMitarbeiterIds.length === 0) {
      toast.error('Bitte Auftrag und mindestens einen Mitarbeiter auswählen.')
      return
    }
    if (endDate < startDate) {
      toast.error('Enddatum muss nach dem Startdatum liegen.')
      return
    }
    const warnings = await checkConflicts()
    if (warnings.length > 0) {
      setConflictWarning(warnings)
      setShowConflictConfirm(true)
      setPendingSave(true)
      return
    }
    await doSave()
  }

  async function handleDelete() {
    if (!existing) return
    setDeleting(true)
    try {
      await deleteZuweisung(existing.id)
      toast.success('Zuweisung gelöscht.')
      onSaved()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setDeleting(false)
  }

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.5)' }} />

      {/* Drawer */}
      <div style={{
        position: 'fixed', right: 0, top: 0, bottom: 0, zIndex: 301,
        width: 560, background: C.surface, borderLeft: `1px solid ${C.border}`,
        display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 32px rgba(0,0,0,0.3)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.text }}>
            {existing ? 'Zuweisung bearbeiten' : 'Neue Zuweisung'}
          </h2>
          <button onClick={onClose} style={{ ...btnGhostStyle, padding: '6px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Auftrag */}
          <div>
            <label style={labelStyle}>Auftrag *</label>
            <div style={{ position: 'relative' }}>
              {preselectedAuftragId && selectedAuftrag ? (
                <div style={{ ...inputStyle, color: C.text, display: 'flex', alignItems: 'center', gap: 8, opacity: 0.7 }}>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: C.muted }}>{selectedAuftrag.auftrag_nr}</span>
                  {selectedAuftrag.titel}
                </div>
              ) : (
                <>
                  <div
                    style={{ ...inputStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                    onClick={() => setShowAuftragDropdown(d => !d)}
                  >
                    {selectedAuftrag ? (
                      <span>{selectedAuftrag.auftrag_nr} – {selectedAuftrag.titel}</span>
                    ) : (
                      <span style={{ color: C.muted }}>Auftrag wählen…</span>
                    )}
                    <ChevronDown size={14} style={{ color: C.muted, flexShrink: 0 }} />
                  </div>
                  {showAuftragDropdown && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                      background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
                      maxHeight: 280, overflowY: 'auto', marginTop: 2,
                      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                    }}>
                      <div style={{ padding: '8px 12px', borderBottom: `1px solid ${C.border}` }}>
                        <input
                          value={auftragSearch}
                          onChange={e => setAuftragSearch(e.target.value)}
                          placeholder="Suchen…"
                          style={{ ...inputStyle, fontSize: 13, padding: '6px 10px' }}
                          autoFocus
                          onClick={e => e.stopPropagation()}
                        />
                      </div>
                      {filteredAuftraege.map(a => (
                        <div
                          key={a.id}
                          onClick={() => { setAuftragId(a.id); setShowAuftragDropdown(false); setAuftragSearch('') }}
                          style={{ padding: '10px 14px', cursor: 'pointer', color: C.text, fontSize: 13 }}
                          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                        >
                          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: C.muted, marginRight: 8 }}>{a.auftrag_nr}</span>
                          {a.titel}
                        </div>
                      ))}
                      {filteredAuftraege.length === 0 && (
                        <div style={{ padding: 16, color: C.muted, fontSize: 13, textAlign: 'center' }}>Keine Aufträge gefunden</div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Mitarbeiter */}
          <div>
            <label style={labelStyle}>
              {existing ? 'Mitarbeiter *' : 'Mitarbeiter * (Mehrfachauswahl möglich)'}
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto', border: `1px solid ${C.border}`, borderRadius: R, padding: '8px 0' }}>
              {mitarbeiterList.map(m => {
                const isSelected = selectedMitarbeiterIds.includes(m.id)
                const disabled = !!(existing && m.id !== existing.mitarbeiter_id)
                return (
                  <label
                    key={m.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '7px 14px',
                      cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.3 : 1,
                      background: isSelected ? 'rgba(17,185,129,0.08)' : 'transparent',
                    }}
                    onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = isSelected ? 'rgba(17,185,129,0.12)' : 'rgba(255,255,255,0.04)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = isSelected ? 'rgba(17,185,129,0.08)' : 'transparent' }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleMitarbeiter(m.id)}
                      disabled={disabled}
                      style={{ accentColor: C.green, width: 15, height: 15 }}
                    />
                    <div style={{ width: 12, height: 12, borderRadius: '50%', background: m.farbe, flexShrink: 0 }} />
                    <span style={{ fontSize: 14, color: C.text, fontWeight: isSelected ? 600 : 400 }}>
                      {m.vorname} {m.nachname}
                    </span>
                    <span style={{ fontSize: 12, color: C.muted, marginLeft: 'auto' }}>
                      {m.rolle === 'meister' ? 'Meister' : m.rolle === 'geselle' ? 'Geselle' : m.rolle === 'azubi' ? 'Azubi' : 'Hilfskraft'}
                    </span>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Date range */}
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

          {/* Status */}
          <div>
            <label style={labelStyle}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value as ZuweisungStatus)} style={{ ...inputStyle, cursor: 'pointer' }}>
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Notizen */}
          <div>
            <label style={labelStyle}>Notizen</label>
            <textarea value={notizen} onChange={e => setNotizen(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Optionale Hinweise…" />
          </div>
        </form>

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: `1px solid ${C.border}`, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {existing ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              style={{ ...btnGhostStyle, color: C.red, borderColor: 'rgba(239,68,68,0.3)' }}
              onMouseEnter={btnGhostHover}
              onMouseLeave={btnGhostLeave}
            >
              <Trash2 size={14} /> Löschen
            </button>
          ) : <div />}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onClose} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              Abbrechen
            </button>
            <button
              onClick={handleSubmit as any}
              disabled={saving}
              style={{ ...btn(), opacity: saving ? 0.7 : 1 }}
              onMouseEnter={saving ? undefined : btnHover}
              onMouseLeave={saving ? undefined : btnLeave}
            >
              {saving ? 'Speichern…' : (existing ? 'Speichern' : `Erstellen${selectedMitarbeiterIds.length > 1 ? ` (${selectedMitarbeiterIds.length})` : ''}`)}
            </button>
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <ConfirmModal
          title="Zuweisung löschen"
          message="Diese Zuweisung unwiderruflich löschen?"
          confirmLabel="Löschen"
          destructive
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      {showConflictConfirm && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: R + 4, padding: 28, maxWidth: 480, width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
              <AlertTriangle size={22} style={{ color: C.orange, flexShrink: 0, marginTop: 2 }} />
              <div>
                <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, color: C.text }}>Terminkonflikt erkannt</h3>
                {conflictWarning.map((w, i) => (
                  <p key={i} style={{ margin: '0 0 6px', fontSize: 14, color: C.muted, lineHeight: 1.5 }}>{w}</p>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowConflictConfirm(false); setPendingSave(false) }} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
                Abbrechen
              </button>
              <button
                onClick={() => { setShowConflictConfirm(false); doSave() }}
                style={{ ...btn(), background: C.orange, boxShadow: 'none' }}
              >
                Trotzdem speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
