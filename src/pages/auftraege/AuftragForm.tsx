import { useState, useEffect } from 'react'
import { X, Plus } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, inputStyle, labelStyle, card } from '../../tokens'
import { createAuftrag, updateAuftrag } from '../../lib/auftraege'
import { listKunden, createKunde } from '../../lib/kunden'
import { KundenForm } from '../kunden/KundenForm'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import type { Auftrag, Kunde } from '../../types/db'
import type { AuftragMitKunde } from '../../lib/auftraege'

interface Props {
  existing?: AuftragMitKunde
  defaultKundeId?: string
  onSaved: (auftrag: Auftrag) => void
  onClose: () => void
}

interface FormState {
  kunde_id: string
  titel: string
  beschreibung: string
  einsatzadresse: string
  leistungsumfang: string
  geschaetzte_dauer_stunden: string
  preistyp: string
  vereinbarter_preis: string
  crew_notizen: string
  notizen: string
}

export function AuftragForm({ existing, defaultKundeId = '', onSaved, onClose }: Props) {
  const { betrieb } = useBetrieb()
  const toast = useToast()
  const [kunden, setKunden] = useState<Kunde[]>([])
  const [form, setForm] = useState<FormState>({
    kunde_id: existing?.kunde_id ?? defaultKundeId,
    titel: existing?.titel ?? '',
    beschreibung: existing?.beschreibung ?? '',
    einsatzadresse: existing?.einsatzadresse ?? '',
    leistungsumfang: existing?.leistungsumfang ?? '',
    geschaetzte_dauer_stunden: existing?.geschaetzte_dauer_stunden?.toString() ?? '',
    preistyp: existing?.preistyp ?? 'festpreis',
    vereinbarter_preis: existing?.vereinbarter_preis?.toString() ?? '',
    crew_notizen: existing?.crew_notizen ?? '',
    notizen: existing?.notizen ?? '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [saving, setSaving] = useState(false)
  const [showNeuerKunde, setShowNeuerKunde] = useState(false)
  const [kundeSearch, setKundeSearch] = useState('')

  useEffect(() => {
    listKunden().then(data => setKunden(data.filter(k => k.aktiv))).catch(() => {})
  }, [])

  // When kunde changes, pre-fill einsatzadresse if empty
  useEffect(() => {
    if (!form.kunde_id || form.einsatzadresse) return
    const k = kunden.find(x => x.id === form.kunde_id)
    if (k) {
      const addr = k.einsatzadresse_default || k.adresse || ''
      if (addr) setForm(f => ({ ...f, einsatzadresse: addr }))
    }
  }, [form.kunde_id, kunden])

  function set(field: keyof FormState, value: string) {
    setForm(f => ({ ...f, [field]: value }))
    if (errors[field]) setErrors(e => ({ ...e, [field]: undefined }))
  }

  function validate(): boolean {
    const e: Partial<Record<keyof FormState, string>> = {}
    if (!form.kunde_id) e.kunde_id = 'Bitte Kunden auswählen'
    if (!form.titel.trim()) e.titel = 'Pflichtfeld'
    const dauer = form.geschaetzte_dauer_stunden ? parseFloat(form.geschaetzte_dauer_stunden) : null
    if (dauer !== null && dauer < 0) e.geschaetzte_dauer_stunden = 'Muss >= 0 sein'
    const preis = form.vereinbarter_preis ? parseFloat(form.vereinbarter_preis) : null
    if (preis !== null && preis < 0) e.vereinbarter_preis = 'Muss >= 0 sein'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!validate() || !betrieb) return
    setSaving(true)
    try {
      const payload = {
        kunde_id: form.kunde_id,
        titel: form.titel.trim(),
        beschreibung: form.beschreibung || null,
        einsatzadresse: form.einsatzadresse || null,
        leistungsumfang: form.leistungsumfang || null,
        geschaetzte_dauer_stunden: form.geschaetzte_dauer_stunden ? parseFloat(form.geschaetzte_dauer_stunden) : null,
        preistyp: form.preistyp || null,
        vereinbarter_preis: form.vereinbarter_preis ? parseFloat(form.vereinbarter_preis) : null,
        crew_notizen: form.crew_notizen || null,
        notizen: form.notizen || null,
      }
      const saved = existing
        ? await updateAuftrag(existing.id, payload)
        : await createAuftrag(betrieb.id, payload)
      toast.success(existing ? 'Auftrag aktualisiert.' : 'Auftrag angelegt.')
      onSaved(saved)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const selectedKunde = kunden.find(k => k.id === form.kunde_id)
  const filteredKunden = kundeSearch
    ? kunden.filter(k => k.firmenname.toLowerCase().includes(kundeSearch.toLowerCase()))
    : kunden
  const [kundeDropdownOpen, setKundeDropdownOpen] = useState(false)

  return (
    <>
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)' }}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{ ...card(), maxWidth: 600, width: '100%', margin: '0 16px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexShrink: 0 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: C.text, margin: 0 }}>
              {existing ? 'Auftrag bearbeiten' : 'Neuer Auftrag'}
            </h2>
            <button onClick={onClose} style={{ ...btnGhostStyle, padding: '6px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1 }}>
            {/* Kunde selector */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Kunde *</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <div
                    onClick={() => setKundeDropdownOpen(o => !o)}
                    style={{ ...inputStyle, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...(errors.kunde_id ? { borderColor: C.red } : {}) }}
                  >
                    <span style={{ color: selectedKunde ? C.text : C.muted }}>
                      {selectedKunde?.firmenname ?? 'Kunde auswählen…'}
                    </span>
                    <span style={{ color: C.muted, fontSize: 12 }}>▾</span>
                  </div>
                  {kundeDropdownOpen && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                      background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
                      maxHeight: 200, overflowY: 'auto', boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                    }}>
                      <input
                        autoFocus
                        placeholder="Suche…"
                        value={kundeSearch}
                        onChange={e => setKundeSearch(e.target.value)}
                        onClick={e => e.stopPropagation()}
                        style={{ ...inputStyle, borderRadius: 0, borderBottom: `1px solid ${C.border}` }}
                      />
                      {filteredKunden.map(k => (
                        <div
                          key={k.id}
                          onClick={() => { set('kunde_id', k.id); setKundeDropdownOpen(false); setKundeSearch('') }}
                          style={{ padding: '9px 12px', cursor: 'pointer', fontSize: 13, color: C.text }}
                          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                        >
                          {k.firmenname}
                        </div>
                      ))}
                      {filteredKunden.length === 0 && (
                        <div style={{ padding: '10px 12px', fontSize: 13, color: C.muted }}>Kein Kunde gefunden</div>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowNeuerKunde(true)}
                  style={{ ...btnGhostStyle, whiteSpace: 'nowrap' }}
                  onMouseEnter={btnGhostHover}
                  onMouseLeave={btnGhostLeave}
                  title="Neuen Kunden anlegen"
                >
                  <Plus size={14} />
                </button>
              </div>
              {errors.kunde_id && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors.kunde_id}</div>}
            </div>

            {/* Titel */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Titel *</label>
              <input value={form.titel} onChange={e => set('titel', e.target.value)}
                style={{ ...inputStyle, ...(errors.titel ? { borderColor: C.red } : {}) }} placeholder="Auftragstitel" />
              {errors.titel && <div style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors.titel}</div>}
            </div>

            {/* Beschreibung */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Beschreibung</label>
              <textarea value={form.beschreibung} onChange={e => set('beschreibung', e.target.value)} rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            {/* Einsatzadresse */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Einsatzadresse</label>
              <textarea value={form.einsatzadresse} onChange={e => set('einsatzadresse', e.target.value)} rows={2} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Wird aus Kundenprofil vorausgefüllt" />
            </div>

            {/* Leistungsumfang */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Leistungsumfang</label>
              <textarea value={form.leistungsumfang} onChange={e => set('leistungsumfang', e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            {/* Dauer + Preistyp */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label style={labelStyle}>Geschätzte Dauer (Std.)</label>
                <input type="number" min="0" step="0.5" value={form.geschaetzte_dauer_stunden} onChange={e => set('geschaetzte_dauer_stunden', e.target.value)}
                  style={{ ...inputStyle, ...(errors.geschaetzte_dauer_stunden ? { borderColor: C.red } : {}) }} />
              </div>
              <div>
                <label style={labelStyle}>Preistyp</label>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                  {[['festpreis', 'Festpreis'], ['stundenlohn', 'Stundenlohn']].map(([val, label]) => (
                    <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.text, cursor: 'pointer' }}>
                      <input type="radio" name="preistyp" value={val} checked={form.preistyp === val} onChange={() => set('preistyp', val)} />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Vereinbarter Preis */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Vereinbarter Preis (€) — optional</label>
              <input type="number" min="0" step="0.01" value={form.vereinbarter_preis} onChange={e => set('vereinbarter_preis', e.target.value)}
                style={{ ...inputStyle, ...(errors.vereinbarter_preis ? { borderColor: C.red } : {}) }}
                placeholder="Wird typischerweise über akzeptiertes Angebot gesetzt" />
            </div>

            {/* Crew */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Crew-Notizen</label>
              <input value={form.crew_notizen} onChange={e => set('crew_notizen', e.target.value)} style={inputStyle} placeholder="Freie Notizen zur Crew, z.B. Projektleitung." />
            </div>

            {/* Notizen */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Notizen</label>
              <textarea value={form.notizen} onChange={e => set('notizen', e.target.value)} rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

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

      {showNeuerKunde && (
        <KundenForm
          onSaved={k => {
            setKunden(prev => [k, ...prev])
            set('kunde_id', k.id)
            setShowNeuerKunde(false)
          }}
          onClose={() => setShowNeuerKunde(false)}
        />
      )}
    </>
  )
}

export default AuftragForm
