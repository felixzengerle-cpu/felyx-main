import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, FileText, Loader2, ExternalLink } from 'lucide-react'
import {
  C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave,
  card, fmtEUR, fmtDate,
} from '../../tokens'
import { supabase } from '../../supabase'
import { useBetrieb } from '../../context/BetriebContext'
import { useToast } from '../../components/Toast'
import { validateBetriebForPdf } from '../../lib/validateBetriebForPdf'
import {
  getRechnungPdfData,
  generateAndStoreRechnungPdf,
  getExistingRechnungPdfUrl,
  getLogoSignedUrl,
} from '../../lib/rechnungPdf'
import type { Rechnung, Position } from '../../types/db'

const STATUS_LABELS: Record<string, string> = {
  offen: 'Offen',
  bezahlt: 'Bezahlt',
  storniert: 'Storniert',
  ueberfaellig: 'Überfällig',
}

const STATUS_COLORS: Record<string, string> = {
  offen: '#F59E0B',
  bezahlt: '#10B981',
  storniert: '#EF4444',
  ueberfaellig: '#EF4444',
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? C.muted
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600,
      color, background: `${color}20`, borderRadius: 20, padding: '3px 10px',
    }}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

export default function RechnungDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const { betrieb } = useBetrieb()

  const [rechnung, setRechnung] = useState<Rechnung | null>(null)
  const [positionen, setPositionen] = useState<Position[]>([])
  const [auftragNr, setAuftragNr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [generatingPdf, setGeneratingPdf] = useState(false)
  const [pdfStoragePath, setPdfStoragePath] = useState<string | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const { data: r, error } = await supabase
        .from('rechnungen')
        .select('*')
        .eq('id', id)
        .single()
      if (error || !r) { navigate('/rechnungen'); return }
      setRechnung(r as Rechnung)
      setPdfStoragePath((r as Rechnung).pdf_storage_path ?? null)

      const { data: pos } = await supabase
        .from('positionen')
        .select('*')
        .eq('rechnung_id', id)
        .order('position_nr', { ascending: true })
      setPositionen((pos ?? []) as Position[])

      if ((r as Rechnung).auftrag_id) {
        const { data: a } = await supabase
          .from('auftraege')
          .select('auftrag_nr')
          .eq('id', (r as Rechnung).auftrag_id!)
          .single()
        setAuftragNr(a?.auftrag_nr ?? null)
      }
    } catch (err: unknown) { toast.error((err as Error).message) }
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  async function handleGeneratePdf() {
    if (!betrieb || !rechnung) return
    const validation = validateBetriebForPdf(betrieb)
    if (!validation.ok) {
      toast.error(`Firmendaten unvollständig: ${validation.missing.join(', ')}. Bitte unter Einstellungen ergänzen.`)
      navigate('/einstellungen/firma')
      return
    }
    setGeneratingPdf(true)
    try {
      const pdfData = await getRechnungPdfData(rechnung.id)
      const logoUrl = betrieb.logo_storage_path
        ? await getLogoSignedUrl(betrieb.logo_storage_path)
        : undefined
      const result = await generateAndStoreRechnungPdf(pdfData, logoUrl)
      setPdfStoragePath(result.pdfStoragePath)
      window.open(result.signedUrl, '_blank', 'noopener,noreferrer')
      toast.success(`PDF erzeugt: ${result.filename}`)
    } catch (err: unknown) {
      toast.error((err as Error).message || 'PDF-Erstellung fehlgeschlagen.')
    }
    setGeneratingPdf(false)
  }

  async function handleOpenExistingPdf() {
    if (!pdfStoragePath) return
    try {
      const url = await getExistingRechnungPdfUrl(pdfStoragePath)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  async function handleMarkBezahlt() {
    if (!rechnung) return
    setUpdatingStatus(true)
    try {
      const { error } = await supabase
        .from('rechnungen')
        .update({ status: 'bezahlt' })
        .eq('id', rechnung.id)
      if (error) throw error
      setRechnung(r => r ? { ...r, status: 'bezahlt' } : r)
      toast.success('Rechnung als bezahlt markiert.')
    } catch (err: unknown) { toast.error((err as Error).message) }
    setUpdatingStatus(false)
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  if (!rechnung) return null

  const netto = Number(rechnung.netto_betrag)
  const mwstBetrag = Number(rechnung.mwst_betrag)
  const brutto = Number(rechnung.brutto_betrag)

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", maxWidth: 900, margin: '0 auto' }}>
      <button onClick={() => navigate('/rechnungen')} style={{ ...btnGhostStyle, marginBottom: 16 }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
        <ArrowLeft size={14} /> Rechnungen
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12, color: C.muted, fontFamily: "'JetBrains Mono',monospace", marginBottom: 4 }}>
            {rechnung.rechnung_nr}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>
              Rechnung {rechnung.rechnung_nr}
            </h1>
            <StatusBadge status={rechnung.status} />
          </div>
          {auftragNr && rechnung.auftrag_id && (
            <Link to={`/auftraege/${rechnung.auftrag_id}`} style={{ fontSize: 13, color: C.green, textDecoration: 'none', marginTop: 4, display: 'inline-block' }}>
              Auftrag {auftragNr} →
            </Link>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {rechnung.status === 'offen' && (
            <button
              onClick={handleMarkBezahlt}
              disabled={updatingStatus}
              style={{ ...btn(), opacity: updatingStatus ? 0.6 : 1 }}
              onMouseEnter={btnHover}
              onMouseLeave={btnLeave}
            >
              Als bezahlt markieren
            </button>
          )}
          {pdfStoragePath ? (
            <button onClick={handleOpenExistingPdf} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              <ExternalLink size={14} /> PDF öffnen
            </button>
          ) : null}
          <button
            onClick={handleGeneratePdf}
            disabled={generatingPdf}
            style={{ ...btnGhostStyle, opacity: generatingPdf ? 0.6 : 1 }}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
          >
            <FileText size={14} />
            {generatingPdf ? 'PDF wird erstellt…' : pdfStoragePath ? 'PDF neu erstellen' : 'PDF erstellen'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
        <div style={card({ padding: '14px 16px' })}>
          <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Rechnungsdatum</div>
          <div style={{ fontSize: 15, color: C.text }}>{fmtDate(rechnung.rechnungsdatum)}</div>
        </div>
        <div style={card({ padding: '14px 16px' })}>
          <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Fällig am</div>
          <div style={{ fontSize: 15, color: rechnung.status === 'offen' && rechnung.faellig_am && new Date(rechnung.faellig_am) < new Date() ? C.red : C.text }}>
            {rechnung.faellig_am ? fmtDate(rechnung.faellig_am) : '—'}
          </div>
        </div>
      </div>

      {/* Positionen */}
      <div style={card({ marginBottom: 20 })}>
        <h3 style={{ fontSize: 13, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 14 }}>Positionen</h3>
        {positionen.length === 0 ? (
          <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>Keine Positionen.</p>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 80px 70px 100px 100px', gap: 8, padding: '8px 0', borderBottom: `1px solid ${C.border}`, fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <span>Pos</span><span>Beschreibung</span><span style={{ textAlign: 'right' }}>Menge</span><span style={{ textAlign: 'center' }}>Einh.</span><span style={{ textAlign: 'right' }}>Einzelpreis</span><span style={{ textAlign: 'right' }}>Gesamt</span>
            </div>
            {positionen.map(p => (
              <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '40px 1fr 80px 70px 100px 100px', gap: 8, padding: '10px 0', borderBottom: `1px solid ${C.border}`, fontSize: 13, color: C.text }}>
                <span style={{ color: C.muted }}>{p.position_nr}</span>
                <span>{p.beschreibung}</span>
                <span style={{ textAlign: 'right' }}>{Number(p.menge)}</span>
                <span style={{ textAlign: 'center', color: C.muted }}>{p.einheit}</span>
                <span style={{ textAlign: 'right' }}>{fmtEUR(Number(p.einzelpreis))}</span>
                <span style={{ textAlign: 'right', fontWeight: 600 }}>{fmtEUR(Number(p.gesamt))}</span>
              </div>
            ))}
          </>
        )}

        {/* Totals */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <div style={{ width: 260 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, color: C.muted }}>
              <span>Netto</span><span>{fmtEUR(netto)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, color: C.muted }}>
              <span>zzgl. {rechnung.mwst_satz}% MwSt.</span><span>{fmtEUR(mwstBetrag)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: `2px solid ${C.border}`, marginTop: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 16, color: C.text }}>Brutto</span>
              <span style={{ fontWeight: 700, fontSize: 18, color: C.green }}>{fmtEUR(brutto)}</span>
            </div>
          </div>
        </div>
      </div>

      {rechnung.notizen && (
        <div style={card()}>
          <h3 style={{ fontSize: 13, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Notizen</h3>
          <p style={{ color: C.text, fontSize: 14, lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line' }}>{rechnung.notizen}</p>
        </div>
      )}
    </div>
  )
}
