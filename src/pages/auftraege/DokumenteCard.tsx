import { useState, useEffect, useRef, useCallback } from 'react'
import { Upload, Download, Trash2, Loader2, File, Image } from 'lucide-react'
import { C, R, btnGhostStyle, btnGhostHover, btnGhostLeave, card, fmtDate } from '../../tokens'
import { listDokumente, uploadDokument, deleteDokument, getSignedUrlForDokument, updateDokumentTyp } from '../../lib/dokumente'
import { useToast } from '../../components/Toast'
import { useBetrieb } from '../../context/BetriebContext'
import { supabase } from '../../supabase'
import type { Dokument } from '../../types/db'

const TYPEN = ['sonstiges', 'foto', 'plan', 'genehmigung', 'protokoll', 'rechnung', 'angebot']

interface Props {
  auftragId: string
}

export function DokumenteCard({ auftragId }: Props) {
  const { betrieb } = useBetrieb()
  const toast = useToast()
  const [dokumente, setDokumente] = useState<Dokument[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const inputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try { setDokumente(await listDokumente(auftragId)) } catch {}
    setLoading(false)
  }, [auftragId])

  useEffect(() => { load() }, [load])

  // Load thumbnail URLs for images
  useEffect(() => {
    const imgs = dokumente.filter(d => d.mime_type?.startsWith('image/'))
    if (!imgs.length) return
    Promise.all(imgs.map(async d => {
      try {
        const url = await getSignedUrlForDokument(d, 60)
        return [d.id, url] as const
      } catch { return null }
    })).then(results => {
      const map: Record<string, string> = {}
      for (const r of results) { if (r) map[r[0]] = r[1] }
      setSignedUrls(prev => ({ ...prev, ...map }))
    })
  }, [dokumente])

  async function handleFiles(files: FileList | null) {
    if (!files?.length || !betrieb) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    setUploading(true)
    let successCount = 0
    for (const file of Array.from(files)) {
      try {
        await uploadDokument(betrieb.id, auftragId, file, 'sonstiges', user.id)
        successCount++
      } catch (err: unknown) {
        toast.error(`${file.name}: ${(err as Error).message}`)
      }
    }
    if (successCount > 0) {
      toast.success(`${successCount} Datei(en) hochgeladen.`)
      await load()
    }
    setUploading(false)
  }

  async function handleDownload(doc: Dokument) {
    try {
      const url = await getSignedUrlForDokument(doc, 300)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  async function handleDelete(doc: Dokument) {
    try {
      await deleteDokument(doc)
      setDokumente(prev => prev.filter(d => d.id !== doc.id))
      toast.success('Dokument gelöscht.')
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  async function handleTypChange(doc: Dokument, typ: string) {
    try {
      await updateDokumentTyp(doc.id, typ)
      setDokumente(prev => prev.map(d => d.id === doc.id ? { ...d, typ } : d))
    } catch (err: unknown) { toast.error((err as Error).message) }
  }

  function formatBytes(bytes: number | null): string {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div style={card({ marginBottom: 0 })}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 14 }}>Dokumente</h3>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? C.green : C.border}`, borderRadius: R,
          padding: '20px', textAlign: 'center', cursor: uploading ? 'default' : 'pointer',
          background: dragOver ? 'rgba(17,185,129,0.04)' : 'transparent',
          transition: 'all 0.15s', marginBottom: dokumente.length > 0 ? 14 : 0,
        }}
      >
        {uploading ? (
          <Loader2 size={20} style={{ color: C.green, animation: 'spin 1s linear infinite', marginBottom: 6 }} />
        ) : (
          <Upload size={20} style={{ color: C.muted, marginBottom: 6 }} />
        )}
        <div style={{ fontSize: 13, color: C.muted }}>
          {uploading ? 'Wird hochgeladen…' : 'Dateien hierher ziehen oder klicken zum Hochladen'}
        </div>
        <input ref={inputRef} type="file" multiple style={{ display: 'none' }} onChange={e => handleFiles(e.target.files)} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>

      {/* File list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 20 }}>
          <Loader2 size={20} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
        </div>
      ) : (
        dokumente.map(doc => (
          <div key={doc.id} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0',
            borderTop: `1px solid ${C.border}`,
          }}>
            {/* Thumbnail or icon */}
            <div style={{ width: 36, height: 36, borderRadius: R, background: C.surface2, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
              {signedUrls[doc.id] ? (
                <img src={signedUrls[doc.id]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : doc.mime_type?.startsWith('image/') ? (
                <Image size={16} style={{ color: C.muted }} />
              ) : (
                <File size={16} style={{ color: C.muted }} />
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {doc.dateiname}
              </div>
              <div style={{ fontSize: 11, color: C.muted }}>{formatBytes(doc.dateigroesse_bytes)} · {fmtDate(doc.created_at)}</div>
            </div>

            <select
              value={doc.typ}
              onChange={e => handleTypChange(doc, e.target.value)}
              style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: C.muted, fontSize: 11, padding: '3px 6px', fontFamily: "'DM Sans',sans-serif", outline: 'none' }}
              onClick={e => e.stopPropagation()}
            >
              {TYPEN.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            <button onClick={() => handleDownload(doc)} style={{ ...btnGhostStyle, padding: '5px 8px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave} title="Herunterladen">
              <Download size={13} />
            </button>
            <button onClick={() => handleDelete(doc)} style={{ ...btnGhostStyle, padding: '5px 8px', color: C.red }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave} title="Löschen">
              <Trash2 size={13} />
            </button>
          </div>
        ))
      )}
    </div>
  )
}

export default DokumenteCard
