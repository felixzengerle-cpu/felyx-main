import { useState } from 'react'
import { X } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, inputStyle, labelStyle, card } from '../../tokens'
import { createKunde, updateKunde } from '../../lib/kunden'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import type { Kunde } from '../../types/db'

interface Props {
  existing?: Kunde
  onSaved: (kunde: Kunde) => void
  onClose: () => void
}

interface FormState {
  firmenname: string
  ansprechpartner: string
  email: string
  telefon: string
  kundentyp: string
  adresse: string
  rechnungsadresse: string
  einsatzadresse_default: string
  ust_id: string
  notizen: string
}

function toForm(k?: Kunde): FormState {
  return {
    firmenname: k?.firmenname ?? '',
    ansprechpartner: k?.ansprechpartner ?? '',
    email: k?.email ?? '',
    telefon: k?.telefon ?? '',
    kundentyp: k?.kundentyp ?? 'gewerbe',
    adresse: k?.adresse ?? '',
    rechnungsadresse: k?.rechnungsadresse ?? '',
    einsatzadresse_default: k?.einsatzadresse_default ?? '',
    ust_id: k?.ust_id ?? '',
    notizen: k?.notizen ?? '',
  }
}

// Defined at module level to prevent remount on every parent render
interface FormFieldProps {
  label: string
  field: keyof FormState
  type?: string
  as?: 'input' | 'textarea'
  rows?: number
  hidden?: boolean
  value: string
  error?: string
  onChange: (field: keyof FormState, value: string) => void
}

function FormField({ label, field, type = 'text', as = 'input', rows = 3, hidden = false, value, error, onChange }: FormFieldProps) {
  if (hidden) return null
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={labelStyle}>{label}</label>
      {as === 'textarea' ? (
        <textarea
          value={value}
          onChange={e => onChange(field, e.target.value)}
          rows={rows}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={e => onChange(field, e.target.value)}
          style={{ ...inputStyle, ...(error ? { borderColor: C.red } : {}) }}
        />
      )}
      {error && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{error}</div>}
    </div>
  )
}

export function KundenForm({ existing, onSaved, onClose }: Props) {
  const { betrieb } = useBetrieb()
  const toast = useToast()
  const [form, setForm] = useState<FormState>(toForm(existing))
  const [errors, setErrors] = useState<Partial<FormState>>({})
  const [saving, setSaving] = useState(false)

  function set(field: keyof FormState, value: string) {
    setForm(f => ({ ...f, [field]: value }))
    if (errors[field]) setErrors(e => ({ ...e, [field]: undefined }))
  }

  function validate(): boolean {
    const e: Partial<FormState> = {}
    if (!form.firmenname.trim()) e.firmenname = 'Pflichtfeld'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Ungültige E-Mail'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!validate() || !betrieb) return
    setSaving(true)
    try {
      const payload = {
        firmenname: form.firmenname.trim(),
        ansprechpartner: form.ansprechpartner || null,
        email: form.email || null,
        telefon: form.telefon || null,
        kundentyp: form.kundentyp || null,
        adresse: form.adresse || null,
        rechnungsadresse: form.rechnungsadresse || null,
        einsatzadresse_default: form.einsatzadresse_default || null,
        ust_id: form.ust_id || null,
        notizen: form.notizen || null,
      }
      const saved = existing
        ? await updateKunde(existing.id, payload)
        : await createKunde(betrieb.id, payload)
      toast.success(existing ? 'Kunde aktualisiert.' : 'Kunde angelegt.')
      onSaved(saved)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ ...card(), maxWidth: 560, width: '100%', margin: '0 16px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexShrink: 0 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: C.text, margin: 0 }}>
            {existing ? 'Kunde bearbeiten' : 'Neuer Kunde'}
          </h2>
          <button onClick={onClose} style={{ ...btnGhostStyle, padding: '6px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1 }}>
          <FormField label="Firmenname *" field="firmenname" value={form.firmenname} error={errors.firmenname} onChange={set} />
          <FormField label="Ansprechpartner" field="ansprechpartner" value={form.ansprechpartner} onChange={set} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <FormField label="E-Mail" field="email" type="email" value={form.email} error={errors.email} onChange={set} />
            <FormField label="Telefon" field="telefon" value={form.telefon} onChange={set} />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Kundentyp</label>
            <select
              value={form.kundentyp}
              onChange={e => set('kundentyp', e.target.value)}
              style={{ ...inputStyle }}
            >
              <option value="gewerbe">Gewerbe</option>
              <option value="privat">Privat</option>
            </select>
          </div>

          <FormField label="USt-ID" field="ust_id" value={form.ust_id} onChange={set} hidden={form.kundentyp !== 'gewerbe'} />

          <FormField label="Adresse (Standard / Rechnungsfallback)" field="adresse" as="textarea" rows={2} value={form.adresse} onChange={set} />
          <FormField label="Rechnungsadresse (optional)" field="rechnungsadresse" as="textarea" rows={2} value={form.rechnungsadresse} onChange={set} />
          <FormField label="Standard-Einsatzadresse (optional)" field="einsatzadresse_default" as="textarea" rows={2} value={form.einsatzadresse_default} onChange={set} />
          <FormField label="Notizen" field="notizen" as="textarea" rows={3} value={form.notizen} onChange={set} />

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" onClick={onClose} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave} disabled={saving}>
              Abbrechen
            </button>
            <button type="submit" style={{ ...btn(), opacity: saving ? 0.6 : 1 }} onMouseEnter={btnHover} onMouseLeave={btnLeave} disabled={saving}>
              {saving ? 'Speichern…' : existing ? 'Aktualisieren' : 'Anlegen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default KundenForm
