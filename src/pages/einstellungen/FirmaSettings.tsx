import { useState, useEffect, useRef } from 'react'
import { Building2, AlertTriangle, Upload, CheckCircle2, Loader2 } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, card, inputStyle, labelStyle } from '../../tokens'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import { supabase } from '../../supabase'
import { validateBetriebForPdf } from '../../lib/validateBetriebForPdf'
import type { Betrieb } from '../../types/db'

type BetriebUpdate = Partial<Betrieb>

interface FormState {
  firmenname: string
  inhaber_name: string
  gewerk: string
  strasse: string
  plz: string
  ort: string
  telefon: string
  email: string
  website: string
  steuernummer: string
  ust_id: string
  handelsregister: string
  geschaeftsfuehrer: string
  bank_name: string
  iban: string
  bic: string
  primary_color: string
  angebot_kopftext: string
  angebot_fusstext: string
  angebot_zahlungsbedingungen: string
  angebot_gueltigkeit_tage: string
}

function toForm(b: Betrieb | null): FormState {
  return {
    firmenname: b?.firmenname ?? '',
    inhaber_name: b?.inhaber_name ?? '',
    gewerk: b?.gewerk ?? '',
    strasse: b?.strasse ?? '',
    plz: b?.plz ?? '',
    ort: b?.ort ?? '',
    telefon: b?.telefon ?? '',
    email: b?.email ?? '',
    website: b?.website ?? '',
    steuernummer: b?.steuernummer ?? '',
    ust_id: b?.ust_id ?? '',
    handelsregister: b?.handelsregister ?? '',
    geschaeftsfuehrer: b?.geschaeftsfuehrer ?? '',
    bank_name: b?.bank_name ?? '',
    iban: b?.iban ?? '',
    bic: b?.bic ?? '',
    primary_color: b?.primary_color ?? '#2563eb',
    angebot_kopftext: b?.angebot_kopftext ?? '',
    angebot_fusstext: b?.angebot_fusstext ?? '',
    angebot_zahlungsbedingungen: b?.angebot_zahlungsbedingungen ?? '',
    angebot_gueltigkeit_tage: b?.angebot_gueltigkeit_tage?.toString() ?? '30',
  }
}

function formatIbanDisplay(raw: string): string {
  return raw.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim()
}

// Section heading component (defined at module level)
function SectionHead({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, marginTop: 8 }}>
      {icon}
      <h2 style={{ fontSize: 13, fontWeight: 700, color: C.text, margin: 0 }}>{title}</h2>
    </div>
  )
}

// Field component defined at module level to prevent remount on parent re-render
interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  as?: 'input' | 'textarea'
  rows?: number
  hint?: string
  half?: boolean
}

function Field({ label, value, onChange, type = 'text', as = 'input', rows = 3, hint, half = false }: FieldProps) {
  return (
    <div style={{ marginBottom: 14, ...(half ? { gridColumn: 'span 1' } : {}) }}>
      <label style={labelStyle}>{label}</label>
      {as === 'textarea' ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          rows={rows}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          style={inputStyle}
        />
      )}
      {hint && <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{hint}</div>}
    </div>
  )
}

export default function FirmaSettings() {
  const { betrieb, reload } = useBetrieb()
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<FormState>(toForm(betrieb))
  const [saving, setSaving] = useState(false)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  // Sync form when betrieb loads
  useEffect(() => {
    if (betrieb) {
      setForm(toForm(betrieb))
      if (betrieb.logo_storage_path) {
        supabase.storage
          .from('betriebe-assets')
          .createSignedUrl(betrieb.logo_storage_path, 60)
          .then(({ data }) => { if (data?.signedUrl) setLogoPreview(data.signedUrl) })
      }
    }
  }, [betrieb?.id])

  function set(field: keyof FormState, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  // ── Logo upload ──────────────────────────────────────────────────────────────
  async function handleLogoFile(file: File) {
    if (!betrieb) return
    if (file.size > 2 * 1024 * 1024) { toast.error('Logo muss kleiner als 2 MB sein.'); return }
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      toast.error('Nur PNG oder JPG erlaubt (SVG wird von PDFs nicht unterstützt).')
      return
    }

    setUploadingLogo(true)
    try {
      const ext = file.type === 'image/png' ? 'png' : 'jpg'
      const path = `${betrieb.id}/logo.${ext}`

      // Delete old logo if it exists and has a different extension
      if (betrieb.logo_storage_path && betrieb.logo_storage_path !== path) {
        await supabase.storage.from('betriebe-assets').remove([betrieb.logo_storage_path])
      }

      const { error: uploadError } = await supabase.storage
        .from('betriebe-assets')
        .upload(path, file, { upsert: true, contentType: file.type })
      if (uploadError) throw new Error(uploadError.message)

      const { error: updateError } = await supabase
        .from('betriebe')
        .update({ logo_storage_path: path })
        .eq('id', betrieb.id)
      if (updateError) throw new Error(updateError.message)

      // Update local preview
      const { data: signed } = await supabase.storage.from('betriebe-assets').createSignedUrl(path, 60)
      if (signed?.signedUrl) setLogoPreview(signed.signedUrl)

      reload()
      toast.success('Logo gespeichert.')
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setUploadingLogo(false)
  }

  // ── Save form ────────────────────────────────────────────────────────────────
  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!betrieb) return
    setSaving(true)
    try {
      const payload: BetriebUpdate = {
        firmenname: form.firmenname.trim() || betrieb.firmenname,
        inhaber_name: form.inhaber_name || null,
        gewerk: form.gewerk || null,
        strasse: form.strasse || null,
        plz: form.plz || null,
        ort: form.ort || null,
        telefon: form.telefon || null,
        email: form.email || null,
        website: form.website || null,
        steuernummer: form.steuernummer || null,
        ust_id: form.ust_id || null,
        handelsregister: form.handelsregister || null,
        geschaeftsfuehrer: form.geschaeftsfuehrer || null,
        bank_name: form.bank_name || null,
        iban: form.iban.replace(/\s/g, '') || null,  // store without spaces
        bic: form.bic || null,
        primary_color: /^#[0-9a-fA-F]{6}$/.test(form.primary_color) ? form.primary_color : '#2563eb',
        angebot_kopftext: form.angebot_kopftext || null,
        angebot_fusstext: form.angebot_fusstext || null,
        angebot_zahlungsbedingungen: form.angebot_zahlungsbedingungen || null,
        angebot_gueltigkeit_tage: parseInt(form.angebot_gueltigkeit_tage) || 30,
      }

      const { error } = await supabase.from('betriebe').update(payload).eq('id', betrieb.id)
      if (error) throw new Error(error.message)

      reload()
      toast.success('Firmendaten gespeichert.')
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setSaving(false)
  }

  // PDF readiness check (uses saved betrieb, not unsaved form)
  const pdfCheck = validateBetriebForPdf(betrieb)

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", maxWidth: 680 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Building2 size={22} style={{ color: C.green }} />
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Firmenstammdaten</h1>
      </div>

      {/* PDF readiness banner */}
      {!pdfCheck.ok && (
        <div style={{
          ...card({ marginBottom: 20 }),
          background: 'rgba(245,158,11,0.08)',
          border: `1px solid rgba(245,158,11,0.35)`,
          display: 'flex', gap: 12, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={16} style={{ color: C.orange, flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.orange, marginBottom: 4 }}>
              Für die PDF-Erzeugung fehlen noch Angaben
            </div>
            <div style={{ fontSize: 12, color: C.muted }}>
              {pdfCheck.missing.join(', ')}
            </div>
          </div>
        </div>
      )}
      {pdfCheck.ok && (
        <div style={{
          ...card({ marginBottom: 20 }),
          background: 'rgba(17,185,129,0.08)',
          border: `1px solid rgba(17,185,129,0.3)`,
          display: 'flex', gap: 10, alignItems: 'center',
        }}>
          <CheckCircle2 size={15} style={{ color: C.green }} />
          <div style={{ fontSize: 12, color: C.green, fontWeight: 600 }}>
            Alle Pflichtangaben für die PDF-Erzeugung sind vollständig.
          </div>
        </div>
      )}

      <form onSubmit={handleSave}>

        {/* ── 1. Logo + Primärfarbe ── */}
        <div style={card({ marginBottom: 16 })}>
          <SectionHead title="Firmenlogo & Erscheinungsbild" />

          <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', marginBottom: 16 }}>
            {/* Logo preview / drop zone */}
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => {
                e.preventDefault()
                setDragOver(false)
                const file = e.dataTransfer.files[0]
                if (file) handleLogoFile(file)
              }}
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: 140, height: 100, border: `2px dashed ${dragOver ? C.green : C.border}`,
                borderRadius: R, display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'border-color 0.15s', flexShrink: 0,
                background: dragOver ? 'rgba(17,185,129,0.06)' : C.surface2,
                overflow: 'hidden',
              }}
            >
              {uploadingLogo ? (
                <Loader2 size={20} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
              ) : logoPreview ? (
                <img src={logoPreview} alt="Logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
              ) : (
                <div style={{ textAlign: 'center', color: C.muted }}>
                  <Upload size={20} style={{ marginBottom: 6 }} />
                  <div style={{ fontSize: 11 }}>PNG / JPG<br />max. 2 MB</div>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handleLogoFile(f) }}
            />

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: C.text, marginBottom: 4 }}>Logo hochladen</div>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 12 }}>
                Erscheint links oben im Briefkopf aller Angebots-PDFs.
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{ ...btnGhostStyle, fontSize: 12 }}
                onMouseEnter={btnGhostHover}
                onMouseLeave={btnGhostLeave}
              >
                <Upload size={13} /> Datei auswählen
              </button>
            </div>
          </div>

          {/* Primary color */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div>
              <label style={labelStyle}>Primärfarbe</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="color"
                  value={form.primary_color}
                  onChange={e => set('primary_color', e.target.value)}
                  style={{ width: 40, height: 32, border: `1px solid ${C.border}`, borderRadius: 4, cursor: 'pointer', background: 'none', padding: 2 }}
                />
                <input
                  type="text"
                  value={form.primary_color}
                  onChange={e => set('primary_color', e.target.value)}
                  placeholder="#2563eb"
                  style={{ ...inputStyle, width: 110 }}
                />
              </div>
            </div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 18 }}>
              Wird für Überschriften und Tabellenköpfe im PDF verwendet.
            </div>
          </div>
        </div>

        {/* ── 2. Firmenanschrift ── */}
        <div style={card({ marginBottom: 16 })}>
          <SectionHead title="Firmenanschrift" />
          <Field label="Firmenname *" value={form.firmenname} onChange={v => set('firmenname', v)} />
          <Field label="Inhaber / Geschäftsführer" value={form.inhaber_name} onChange={v => set('inhaber_name', v)} hint="Erscheint unter der Unterschriftslinie im Angebot" />
          <Field label="Gewerk" value={form.gewerk} onChange={v => set('gewerk', v)} />
          <Field label="Straße und Hausnummer" value={form.strasse} onChange={v => set('strasse', v)} />
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 12 }}>
            <Field label="PLZ" value={form.plz} onChange={v => set('plz', v)} />
            <Field label="Ort" value={form.ort} onChange={v => set('ort', v)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Telefon" value={form.telefon} onChange={v => set('telefon', v)} type="tel" />
            <Field label="E-Mail" value={form.email} onChange={v => set('email', v)} type="email" />
          </div>
          <Field label="Website" value={form.website} onChange={v => set('website', v)} type="url" />
        </div>

        {/* ── 3. Steuerliche Angaben ── */}
        <div style={card({ marginBottom: 16 })}>
          <SectionHead title="Steuerliche Angaben" />
          <Field
            label="Steuernummer"
            value={form.steuernummer}
            onChange={v => set('steuernummer', v)}
            hint="Deine deutsche Steuernummer (z.B. 12/345/67890)"
          />
          <Field
            label="USt-IdNr."
            value={form.ust_id}
            onChange={v => set('ust_id', v)}
            hint="USt-IdNr., z.B. DE123456789. Nur bei umsatzsteuerlich registrierten Betrieben."
          />
          <Field
            label="Handelsregister"
            value={form.handelsregister}
            onChange={v => set('handelsregister', v)}
            hint="HRB-Nr. samt Amtsgericht, z.B. HRB 12345 Amtsgericht München. Nur bei GmbH/UG."
          />
          <Field
            label="Geschäftsführer"
            value={form.geschaeftsfuehrer}
            onChange={v => set('geschaeftsfuehrer', v)}
            hint="Pflichtangabe bei GmbH/UG."
          />
        </div>

        {/* ── 4. Bankverbindung ── */}
        <div style={card({ marginBottom: 16 })}>
          <SectionHead title="Bankverbindung" />
          <Field label="Kreditinstitut" value={form.bank_name} onChange={v => set('bank_name', v)} />
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>IBAN</label>
            <input
              type="text"
              value={formatIbanDisplay(form.iban)}
              onChange={e => set('iban', e.target.value.replace(/\s/g, ''))}
              placeholder="DE89 3704 0044 0532 0130 00"
              style={inputStyle}
            />
            <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
              Wird formatiert angezeigt, ohne Leerzeichen gespeichert.
            </div>
          </div>
          <Field label="BIC" value={form.bic} onChange={v => set('bic', v)} />
        </div>

        {/* ── 5. Angebotsstandards ── */}
        <div style={card({ marginBottom: 24 })}>
          <SectionHead title="Angebotsstandards" />
          <Field
            label="Einleitungstext (Kopftext)"
            value={form.angebot_kopftext}
            onChange={v => set('angebot_kopftext', v)}
            as="textarea"
            rows={3}
            hint='Erscheint vor der Positionsliste. Standard: "Sehr geehrte Damen und Herren, …"'
          />
          <Field
            label="Schlussformel (Fußtext)"
            value={form.angebot_fusstext}
            onChange={v => set('angebot_fusstext', v)}
            as="textarea"
            rows={3}
            hint='Erscheint nach den Summen. Standard: "Wir würden uns freuen, …"'
          />
          <Field
            label="Zahlungsbedingungen"
            value={form.angebot_zahlungsbedingungen}
            onChange={v => set('angebot_zahlungsbedingungen', v)}
            as="textarea"
            rows={2}
            hint='Standard: "Zahlbar innerhalb von 14 Tagen nach Erhalt der Rechnung ohne Abzug."'
          />
          <div>
            <label style={labelStyle}>Angebotsgültigkeit (Tage)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={form.angebot_gueltigkeit_tage}
              onChange={e => set('angebot_gueltigkeit_tage', e.target.value)}
              style={{ ...inputStyle, width: 100 }}
            />
            <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
              Wird verwendet, wenn beim Angebot kein "Gültig bis"-Datum gesetzt ist.
            </div>
          </div>
        </div>

        {/* ── Save button ── */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            style={{ ...btn(), opacity: saving ? 0.65 : 1 }}
            onMouseEnter={btnHover}
            onMouseLeave={btnLeave}
            disabled={saving}
          >
            {saving ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Speichern…</> : 'Speichern'}
          </button>
        </div>

      </form>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
