import { supabase } from '../supabase'
import type { Dokument, DokumentInsert } from '../types/db'

const DEFAULT_BUCKET = 'auftrag-dokumente'

export async function listDokumente(auftragId?: string): Promise<Dokument[]> {
  let q = supabase
    .from('dokumente')
    .select('*')
    .order('created_at', { ascending: false })
  if (auftragId) q = q.eq('auftrag_id', auftragId)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

interface UploadResult {
  dokument: Dokument
  storagePath: string
}

export async function uploadDokument(
  betriebId: string,
  auftragId: string,
  file: File,
  typ: string,
  userId: string,
  bucket = DEFAULT_BUCKET
): Promise<UploadResult> {
  const uuid = crypto.randomUUID()
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `${betriebId}/${auftragId}/${uuid}-${safeName}`

  const { error: storageErr } = await supabase.storage
    .from(bucket)
    .upload(storagePath, file)
  if (storageErr) throw new Error(`Storage-Fehler: ${storageErr.message}`)

  const payload: DokumentInsert = {
    betrieb_id: betriebId,
    auftrag_id: auftragId,
    typ,
    dateiname: file.name,
    storage_path: storagePath,
    bucket_name: bucket,
    mime_type: file.type || null,
    dateigroesse_bytes: file.size,
    hochgeladen_von: userId,
  }

  const { data, error: dbErr } = await supabase
    .from('dokumente')
    .insert(payload)
    .select()
    .single()

  if (dbErr) {
    await supabase.storage.from(bucket).remove([storagePath])
    throw new Error(`Datenbankfehler: ${dbErr.message}`)
  }

  return { dokument: data, storagePath }
}

export async function deleteDokument(doc: Dokument): Promise<void> {
  const { error: dbErr } = await supabase.from('dokumente').delete().eq('id', doc.id)
  if (dbErr) throw dbErr

  const bucket = doc.bucket_name || DEFAULT_BUCKET
  await supabase.storage.from(bucket).remove([doc.storage_path])
}

export async function updateDokumentTyp(id: string, typ: string): Promise<void> {
  const { error } = await supabase.from('dokumente').update({ typ }).eq('id', id)
  if (error) throw error
}

export async function getSignedUrl(storagePath: string, expiresIn = 300, bucket = DEFAULT_BUCKET): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresIn)
  if (error) throw error
  return data.signedUrl
}

export async function getSignedUrlForDokument(doc: Dokument, expiresIn = 300): Promise<string> {
  return getSignedUrl(doc.storage_path, expiresIn, doc.bucket_name || DEFAULT_BUCKET)
}

export async function getSignedUrlForPreview(storagePath: string, bucket = DEFAULT_BUCKET): Promise<string> {
  return getSignedUrl(storagePath, 60, bucket)
}
