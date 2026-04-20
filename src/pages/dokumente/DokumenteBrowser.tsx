import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Folder, Download, Loader2, File, Image } from 'lucide-react'
import { C, R, btnGhostStyle, btnGhostHover, btnGhostLeave, card, fmtDate } from '../../tokens'
import { listDokumente, getSignedUrlForDokument } from '../../lib/dokumente'
import { useToast } from '../../components/Toast'
import type { Dokument } from '../../types/db'

const TYPEN = ['', 'foto', 'plan', 'genehmigung', 'protokoll', 'rechnung', 'angebot', 'sonstiges']

export default function DokumenteBrowser() {
  const navigate = useNavigate()
  const toast = useToast()
  const [dokumente, setDokumente] = useState<Dokument[]>([])
  const [loading, setLoading] = useState(true)
  const [typFilter, setTypFilter] = useState('')
  const [search, setSearch] = useState('')
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})

  async function load() {
    setLoading(true)
    try { setDokumente(await listDokumente()) } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const imgs = dokumente.filter(d => d.mime_type?.startsWith('image/'))
    if (!imgs.length) return
    Promise.all(imgs.map(async d => {
      try { return [d.id, await getSignedUrlForDokument(d, 60)] as const }
      catch { return null }
    })).then(results => {
      const map: Record<string, string> = {}
      for (const r of results) { if (r) map[r[0]] = r[1] }
      setSignedUrls(prev => ({ ...prev, ...map }))
    })
  }, [dokumente])

  async function handleDownload(doc: Dokument) {
    try {
      const url = await getSignedUrlForDokument(doc, 300)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  function formatBytes(bytes: number | null): string {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const filtered = dokumente
    .filter(d => !typFilter || d.typ === typFilter)
    .filter(d => !search || d.dateiname.toLowerCase().includes(search.toLowerCase()))

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Dokumente</h1>
        <p style={{ color: C.muted, fontSize: 13, margin: '4px 0 0' }}>{dokumente.length} Dokumente insgesamt</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <input
          placeholder="Dateiname suchen…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: C.text, fontSize: 13, padding: '7px 12px', fontFamily: "'DM Sans',sans-serif", outline: 'none', width: 220 }}
        />
        <select
          value={typFilter}
          onChange={e => setTypFilter(e.target.value)}
          style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: typFilter ? C.text : C.muted, fontSize: 13, padding: '7px 12px', fontFamily: "'DM Sans',sans-serif", outline: 'none' }}
        >
          <option value="">Alle Typen</option>
          {TYPEN.filter(Boolean).map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '40vh' }}>
          <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted }}>
          <Folder size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p style={{ margin: 0 }}>
            {search || typFilter ? 'Keine Dokumente entsprechen dem Filter.' : 'Noch keine Dokumente. Laden Sie Dokumente über einen Auftrag hoch.'}
          </p>
        </div>
      ) : (
        <div style={card({ padding: 0, overflow: 'hidden' })}>
          {filtered.map(doc => (
            <div key={doc.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
              borderBottom: `1px solid ${C.border}`,
            }}>
              {/* Thumbnail */}
              <div style={{ width: 40, height: 40, borderRadius: R, background: C.surface2, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                {signedUrls[doc.id] ? (
                  <img src={signedUrls[doc.id]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : doc.mime_type?.startsWith('image/') ? (
                  <Image size={16} style={{ color: C.muted }} />
                ) : (
                  <File size={16} style={{ color: C.muted }} />
                )}
              </div>

              {/* Name + meta */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {doc.dateiname}
                </div>
                <div style={{ fontSize: 12, color: C.muted, display: 'flex', gap: 12 }}>
                  <span>{formatBytes(doc.dateigroesse_bytes)}</span>
                  <span>{fmtDate(doc.created_at)}</span>
                  {doc.auftrag_id && (
                    <button
                      onClick={() => navigate(`/auftraege/${doc.auftrag_id}`)}
                      style={{ background: 'none', border: 'none', color: C.green, cursor: 'pointer', fontSize: 12, fontFamily: "'DM Sans',sans-serif", padding: 0 }}
                    >
                      Zum Auftrag →
                    </button>
                  )}
                </div>
              </div>

              {/* Typ badge */}
              <span style={{
                fontSize: 10, fontWeight: 600, color: C.muted, background: C.surface2,
                padding: '2px 8px', borderRadius: 10, textTransform: 'uppercase', letterSpacing: '0.04em',
              }}>
                {doc.typ}
              </span>

              {/* Download */}
              <button onClick={() => handleDownload(doc)} style={{ ...btnGhostStyle, padding: '6px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave} title="Herunterladen">
                <Download size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
