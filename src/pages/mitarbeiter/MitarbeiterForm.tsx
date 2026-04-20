import { useState } from 'react'
import { X } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, inputStyle, labelStyle } from '../../tokens'
import { createMitarbeiter, updateMitarbeiter } from '../../lib/planung'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import type { Mitarbeiter, MitarbeiterRolle } from '../../types/db'

const COLOR_PALETTE = [
  '#2563eb', '#10b981', '#f59e0b', '#ec4899',
  '#8b5cf6', '#6b7280', '#14b8a6', '#f43f5e',
  '#84cc16', '#06b6d4',
]

const ROLLEN: { value: MitarbeiterRolle; label: string }[] = [
  { value: 'meister',    label: 'Meister' },
  { value: 'geselle',    label: 'Geselle' },
  { value: 'azubi',      label: 'Azubi' },
  { value: 'hilfskraft', label: 'Hilfskraft' },
]

interface Props {
  existing?: Mitarbeiter
  onSaved: (m: Mitarbeiter) => void
  onClose: () => void
}

export function MitarbeiterForm({ existing, onSaved, onClose }: Props) {
  const { betrieb } = useBetrieb()
  const toast = useToast()
  const randomColor = COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]

  const [vorname, setVorname] = useState(existing?.vorname ?? '')
  const [nachname, setNachname] = useState(existing?.nachname ?? '')
  const [rolle, setRolle] = useState<MitarbeiterRolle>(existing?.rolle ?? 'geselle')
  const [telefon, setTelefon] = useState(existing?.telefon ?? '')
  const [email, setEmail] = useState(existing?.email ?? '')
  const [farbe, setFarbe] = useState(existing?.farbe ?? randomColor)
  const [notizen, setNotizen] = useState(existing?.notizen ?? '')
  const [customColor, setCustomColor] = useState(
    COLOR_PALETTE.includes(existing?.farbe ?? '') ? '' : (existing?.farbe ?? '')
  )
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (!vorname.trim()) errs.vorname = 'Vorname ist erforderlich'
    if (!nachname.trim()) errs.nachname = 'Nachname ist erforderlich'
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Ungültige E-Mail-Adresse'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate() || !betrieb) return
    setSaving(true)
    try {
      const payload = {
        vorname: vorname.trim(),
        nachname: nachname.trim(),
        rolle,
        telefon: telefon.trim() || null,
        email: email.trim() || null,
        farbe: customColor.trim() || farbe,
        notizen: notizen.trim() || null,
      }
      const saved = existing
        ? await updateMitarbeiter(existing.id, payload)
        : await createMitarbeiter(betrieb.id, payload)
      toast.success(existing ? 'Mitarbeiter aktualisiert.' : 'Mitarbeiter erstellt.')
      onSaved(saved)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setSaving(false)
  }

  const effectiveFarbe = customColor.trim() || farbe

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 400, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: R + 4, padding: 28, width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.text }}>
            {existing ? 'Mitarbeiter bearbeiten' : 'Neuer Mitarbeiter'}
          </h2>
          <button onClick={onClose} style={{ ...btnGhostStyle, padding: '6px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={labelStyle}>Vorname *</label>
              <input
                value={vorname}
                onChange={e => setVorname(e.target.value)}
                style={{ ...inputStyle, borderColor: errors.vorname ? C.red : C.border }}
                placeholder="Martin"
              />
              {errors.vorname && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors.vorname}</div>}
            </div>
            <div>
              <label style={labelStyle}>Nachname *</label>
              <input
                value={nachname}
                onChange={e => setNachname(e.target.value)}
                style={{ ...inputStyle, borderColor: errors.nachname ? C.red : C.border }}
                placeholder="Weber"
              />
              {errors.nachname && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors.nachname}</div>}
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <label style={labelStyle}>Rolle *</label>
            <select
              value={rolle}
              onChange={e => setRolle(e.target.value as MitarbeiterRolle)}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              {ROLLEN.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
            <div>
              <label style={labelStyle}>Telefon</label>
              <input
                value={telefon}
                onChange={e => setTelefon(e.target.value)}
                style={inputStyle}
                placeholder="+49 170 1234567"
                type="tel"
              />
            </div>
            <div>
              <label style={labelStyle}>E-Mail</label>
              <input
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={{ ...inputStyle, borderColor: errors.email ? C.red : C.border }}
                placeholder="m.weber@beispiel.de"
                type="email"
              />
              {errors.email && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors.email}</div>}
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <label style={labelStyle}>Farbe (Kalenderdarstellung)</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              {COLOR_PALETTE.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => { setFarbe(c); setCustomColor('') }}
                  style={{
                    width: 28, height: 28, borderRadius: '50%', background: c, border: 'none', cursor: 'pointer',
                    outline: (customColor ? false : farbe === c) ? `3px solid white` : 'none',
                    outlineOffset: 2,
                  }}
                />
              ))}
              <div
                style={{
                  width: 28, height: 28, borderRadius: '50%', background: effectiveFarbe,
                  border: `2px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, color: '#fff', cursor: 'default',
                }}
                title="Aktuelle Farbe"
              />
            </div>
            <input
              value={customColor}
              onChange={e => setCustomColor(e.target.value)}
              style={inputStyle}
              placeholder="Eigene Farbe, z.B. #3b82f6"
              maxLength={7}
            />
          </div>

          <div style={{ marginTop: 16 }}>
            <label style={labelStyle}>Notizen</label>
            <textarea
              value={notizen}
              onChange={e => setNotizen(e.target.value)}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }}
              placeholder="Optionale Bemerkungen…"
            />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24 }}>
            <button type="button" onClick={onClose} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ ...btn(), opacity: saving ? 0.7 : 1 }}
              onMouseEnter={saving ? undefined : btnHover}
              onMouseLeave={saving ? undefined : btnLeave}
            >
              {saving ? 'Speichern…' : (existing ? 'Speichern' : 'Erstellen')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
