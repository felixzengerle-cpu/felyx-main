import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from '../supabase'
import { useBetrieb } from '../context/BetriebContext'
import { useToast } from '../components/Toast'
import {
  Check, Clock, AlertTriangle, Upload, RefreshCw,
  Building2, FileText, Euro, Loader2,
} from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave } from '../tokens'

const N8N_REMINDER_URL = 'https://jasper-graefe.app.n8n.cloud/webhook/invoice-reminder'

const fmt = (n) => Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'EUR' })
const fmtD = (d) => d ? new Date(d).toLocaleDateString('en-US') : '—'

const statusMap = {
  bezahlt:      { label: 'Paid',      color: C.green,  bg: 'rgba(17,185,129,0.12)',  icon: Check },
  paid:         { label: 'Paid',      color: C.green,  bg: 'rgba(17,185,129,0.12)',  icon: Check },
  offen:        { label: 'Open',      color: C.orange, bg: 'rgba(245,158,11,0.12)',  icon: Clock },
  open:         { label: 'Open',      color: C.orange, bg: 'rgba(245,158,11,0.12)',  icon: Clock },
  ueberfaellig: { label: 'Overdue',   color: C.red,    bg: 'rgba(239,68,68,0.12)',   icon: AlertTriangle },
  overdue:      { label: 'Overdue',   color: C.red,    bg: 'rgba(239,68,68,0.12)',   icon: AlertTriangle },
  storniert:    { label: 'Cancelled', color: C.grey,   bg: 'rgba(100,116,139,0.12)', icon: Clock },
  cancelled:    { label: 'Cancelled', color: C.grey,   bg: 'rgba(100,116,139,0.12)', icon: Clock },
}

function StatusBadge({ status }) {
  const s = statusMap[status] || statusMap.open; const Icon = s.icon
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, color: s.color, background: s.bg }}>
      <Icon size={11} />{s.label}
    </span>
  )
}

export default function Dashboard() {
  const { betrieb: activeBetrieb, reload: reloadBetrieb } = useBetrieb()
  const toast = useToast()
  const [rechnungen, setRechnungen] = useState([])
  const [positionen, setPositionen] = useState({})
  const [expandedInvoice, setExpandedInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [flashId, setFlashId] = useState(null)
  const [reminderSent, setReminderSent] = useState({})
  const [reminderLoading, setReminderLoading] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => {
    if (activeBetrieb) loadRechnungen(activeBetrieb.id)
    else setLoading(false)
  }, [activeBetrieb])

  async function loadRechnungen(betriebId) {
    setLoading(true)
    const { data } = await supabase.from('rechnungen')
      .select('*,kunden(firmenname,ansprechpartner,email)')
      .eq('betrieb_id', betriebId)
      .order('rechnungsdatum', { ascending: false })
    setRechnungen(data || [])
    setLoading(false)
  }

  async function sendReminder(r) {
    if (!activeBetrieb) return
    setReminderLoading(r.id)
    try {
      const res = await fetch(N8N_REMINDER_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: r.kunden?.firmenname || '',
          customer_email: r.kunden?.email || '',
          invoice_number: r.rechnung_nr,
          amount: r.brutto_betrag,
          due_date: r.faellig_am,
          business_name: activeBetrieb.firmenname,
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setReminderSent(prev => ({ ...prev, [r.id]: 'sent' }))
    } catch {
      setReminderSent(prev => ({ ...prev, [r.id]: 'failed' }))
    }
    setReminderLoading(null)
  }

  async function loadPositionen(rechnungId) {
    if (positionen[rechnungId]) return
    const { data } = await supabase.from('positionen').select('*').eq('rechnung_id', rechnungId).order('position_nr')
    if (data) setPositionen(prev => ({ ...prev, [rechnungId]: data }))
  }

  function toggleInvoice(id) {
    if (expandedInvoice === id) { setExpandedInvoice(null) } else { setExpandedInvoice(id); loadPositionen(id) }
  }

  async function handleFile(file) {
    if (!file || !file.name.endsWith('.csv')) { toast.error('Bitte eine CSV-Datei hochladen.'); return }
    if (!activeBetrieb) return
    setUploading(true)
    try {
      const text = await file.text(); const lines = text.split('\n').filter(l => l.trim())
      if (lines.length < 2) throw new Error('Empty file')
      const headers = lines[0].split(';').map(h => h.trim().toLowerCase()); let imported = 0
      for (const row of lines.slice(1)) {
        const cols = row.split(';').map(c => c.trim()); if (cols.length < 3) continue
        const gv = (keys) => { for (const k of keys) { const i = headers.indexOf(k); if (i !== -1 && cols[i]) return cols[i] } return null }
        const nr = gv(['invoice_nr', 'rechnung_nr', 'rechnungsnummer', 'invoice_number', 'nr']) || `IMP-${Date.now()}-${imported}`
        const netto = parseFloat((gv(['net', 'net_amount', 'netto', 'netto_betrag', 'betrag']) || '0').replace(',', '.'))
        const mwst = parseFloat((gv(['vat', 'vat_rate', 'mwst', 'mwst_satz', 'tax']) || '19').replace(',', '.'))
        const mb = netto * (mwst / 100); const brutto = netto + mb
        const { data, error } = await supabase.from('rechnungen').insert({
          betrieb_id: activeBetrieb.id, rechnung_nr: nr, netto_betrag: netto, mwst_satz: mwst,
          mwst_betrag: Math.round(mb * 100) / 100, brutto_betrag: Math.round(brutto * 100) / 100,
          rechnungsdatum: gv(['date', 'invoice_date', 'datum', 'rechnungsdatum']) || new Date().toISOString().split('T')[0],
          faellig_am: gv(['due', 'faellig', 'faellig_am']) || null,
          status: gv(['status']) || 'open', quelle: 'csv_import', notizen: `Imported from ${file.name}`,
        }).select()
        if (!error && data) { imported++; setFlashId(data[0].id) }
      }
      await loadRechnungen(activeBetrieb.id); setTimeout(() => setFlashId(null), 3000)
      toast.success(`${imported} Rechnung(en) importiert.`)
    } catch (e) { toast.error('Import fehlgeschlagen: ' + e.message) }
    setUploading(false)
  }

  const onDrop = useCallback((e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]) }, [activeBetrieb])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  if (!activeBetrieb) return (
    <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted }}>
      <Building2 size={32} style={{ marginBottom: 12, opacity: 0.3 }} />
      <p>Noch kein Betrieb eingerichtet. Bitte schließen Sie das Onboarding ab.</p>
    </div>
  )

  const offene = rechnungen.filter(r => ['offen', 'open'].includes(r.status))
  const ueberfaellige = rechnungen.filter(r => ['ueberfaellig', 'overdue'].includes(r.status))
  const totalUmsatz = rechnungen.reduce((s, r) => s + Number(r.brutto_betrag || 0), 0)
  const offenerBetrag = offene.reduce((s, r) => s + Number(r.brutto_betrag || 0), 0)
  const ueberfaelligerBetrag = ueberfaellige.reduce((s, r) => s + Number(r.brutto_betrag || 0), 0)

  const thStyle = { textAlign: 'left', padding: '11px 16px', fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: `1px solid ${C.border}`, background: C.surface2 }
  const tdStyle = (f) => ({ padding: '13px 16px', borderBottom: `1px solid ${C.border}`, background: f ? 'rgba(59,130,246,0.06)' : 'transparent', transition: 'background 0.2s', color: C.text })

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: '0 0 20px' }}>Rechnungen</h1>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { icon: FileText,      label: 'Rechnungen',    value: rechnungen.length,        color: C.blue },
          { icon: Euro,          label: 'Gesamtumsatz',  value: fmt(totalUmsatz),         color: C.green },
          { icon: Clock,         label: 'Offen',         value: fmt(offenerBetrag),       color: C.orange, sub: `${offene.length} Rechnung(en)` },
          { icon: AlertTriangle, label: 'Überfällig',    value: fmt(ueberfaelligerBetrag),color: C.red,    sub: `${ueberfaellige.length} Rechnung(en)` },
        ].map((stat, i) => (
          <div key={i} style={{ padding: '18px 20px', borderRadius: R, background: C.surface, border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
              <stat.icon size={12} style={{ color: stat.color }} />{stat.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: stat.color }}>{stat.value}</div>
            {stat.sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>{stat.sub}</div>}
          </div>
        ))}
      </div>

      {/* Overdue alert */}
      {ueberfaellige.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', marginBottom: 16, borderRadius: R, background: 'rgba(239,68,68,0.08)', borderLeft: `3px solid ${C.red}` }}>
          <AlertTriangle size={15} style={{ color: C.red, flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: C.text }}>
            <strong style={{ color: C.red }}>{ueberfaellige.length} überfällige Rechnung(en)</strong> — {fmt(ueberfaelligerBetrag)} ausstehend
          </span>
        </div>
      )}

      {/* Rechnungen table */}
      <div style={{ background: C.surface, borderRadius: R, border: `1px solid ${C.border}`, overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: `1px solid ${C.border}` }}>
          <span style={{ fontWeight: 600, fontSize: 15, color: C.text }}>Rechnungen</span>
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ fontSize: 12, color: C.muted }}>{rechnungen.length} Einträge</span>
            <button onClick={() => activeBetrieb && loadRechnungen(activeBetrieb.id)} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              <RefreshCw size={13} />
            </button>
          </div>
        </div>
        {rechnungen.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: C.muted }}>
            <FileText size={32} style={{ marginBottom: 12, opacity: 0.3 }} />
            <p style={{ marginBottom: 4 }}>Noch keine Rechnungen.</p>
            <p style={{ fontSize: 13 }}>Importieren Sie Rechnungen über den CSV-Upload unten.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>{['', 'Nr.', 'Kunde', 'Netto', 'MwSt.', 'Brutto', 'Datum', 'Fällig', 'Status', 'Quelle', 'Aktion'].map((h, i) => <th key={i} style={thStyle}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rechnungen.map(r => {
                const flash = flashId === r.id
                const expanded = expandedInvoice === r.id
                const pos = positionen[r.id] || []
                const reminderState = reminderSent[r.id]
                const isOverdue = ['ueberfaellig', 'overdue'].includes(r.status)
                return (
                  <>
                    <tr key={r.id} style={{ background: flash ? 'rgba(59,130,246,0.06)' : 'transparent' }}>
                      <td style={tdStyle(flash)}>
                        <button onClick={() => toggleInvoice(r.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontFamily: "'DM Sans',sans-serif" }}>
                          {expanded ? '▾' : '▸'}
                        </button>
                      </td>
                      <td style={{ ...tdStyle(flash), fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{r.rechnung_nr}</td>
                      <td style={tdStyle(flash)}>{r.kunden?.firmenname || '—'}</td>
                      <td style={{ ...tdStyle(flash), fontFamily: "'JetBrains Mono',monospace" }}>{fmt(r.netto_betrag)}</td>
                      <td style={{ ...tdStyle(flash), color: C.muted, fontSize: 12 }}>{r.mwst_satz}%</td>
                      <td style={{ ...tdStyle(flash), fontWeight: 600, fontFamily: "'JetBrains Mono',monospace" }}>{fmt(r.brutto_betrag)}</td>
                      <td style={{ ...tdStyle(flash), color: C.muted }}>{fmtD(r.rechnungsdatum)}</td>
                      <td style={{ ...tdStyle(flash), color: isOverdue ? C.red : C.muted }}>{fmtD(r.faellig_am)}</td>
                      <td style={tdStyle(flash)}><StatusBadge status={r.status} /></td>
                      <td style={{ ...tdStyle(flash), fontSize: 11, color: C.grey }}>{r.quelle || '—'}</td>
                      <td style={tdStyle(flash)}>
                        {isOverdue && (
                          <button
                            onClick={() => sendReminder(r)}
                            disabled={reminderLoading === r.id || reminderState === 'sent'}
                            style={{ ...btnGhostStyle, fontSize: 12, padding: '5px 10px', ...(reminderState === 'sent' ? { color: C.green } : reminderState === 'failed' ? { color: C.red } : {}) }}
                            onMouseEnter={btnGhostHover}
                            onMouseLeave={btnGhostLeave}
                          >
                            {reminderLoading === r.id ? '…' : reminderState === 'sent' ? '✓ Versendet' : reminderState === 'failed' ? '✗ Fehler' : 'Mahnung'}
                          </button>
                        )}
                      </td>
                    </tr>
                    {expanded && (
                      <tr key={`${r.id}-pos`}>
                        <td colSpan={11} style={{ padding: '0 16px 12px 40px', background: 'rgba(0,0,0,0.1)' }}>
                          {pos.length === 0 ? (
                            <span style={{ fontSize: 12, color: C.muted }}>Keine Positionen</span>
                          ) : (
                            <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                              <thead>
                                <tr>{['Pos', 'Beschreibung', 'Menge', 'Einheit', 'Einzelpreis', 'Gesamt'].map(h => <th key={h} style={{ textAlign: 'left', padding: '4px 8px', color: C.muted, fontWeight: 600 }}>{h}</th>)}</tr>
                              </thead>
                              <tbody>
                                {pos.map(p => (
                                  <tr key={p.id}>
                                    <td style={{ padding: '3px 8px', color: C.muted }}>{p.position_nr}</td>
                                    <td style={{ padding: '3px 8px', color: C.text }}>{p.beschreibung}</td>
                                    <td style={{ padding: '3px 8px', color: C.muted }}>{p.menge}</td>
                                    <td style={{ padding: '3px 8px', color: C.muted }}>{p.einheit}</td>
                                    <td style={{ padding: '3px 8px', fontFamily: "'JetBrains Mono',monospace" }}>{fmt(p.einzelpreis)}</td>
                                    <td style={{ padding: '3px 8px', fontFamily: "'JetBrains Mono',monospace', fontWeight: 600" }}>{fmt(p.gesamt)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* CSV Upload */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? C.green : C.border}`, borderRadius: R,
          padding: '28px', textAlign: 'center', cursor: 'pointer',
          background: dragOver ? 'rgba(17,185,129,0.04)' : 'transparent',
          transition: 'all 0.15s',
        }}
      >
        {uploading ? (
          <Loader2 size={22} style={{ color: C.green, animation: 'spin 1s linear infinite', marginBottom: 8 }} />
        ) : (
          <Upload size={22} style={{ color: C.muted, marginBottom: 8 }} />
        )}
        <div style={{ fontWeight: 600, color: C.text, marginBottom: 4 }}>
          {uploading ? 'Wird importiert…' : 'CSV hier ablegen oder klicken'}
        </div>
        <div style={{ fontSize: 13, color: C.muted }}>invoice_nr;net;vat;date;due;status</div>
        <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={e => handleFile(e.target.files?.[0])} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  )
}
