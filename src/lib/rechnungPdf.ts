import { createElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import { supabase } from '../supabase'
import { RechnungPDF } from '../pdf/RechnungPDF'
import type { RechnungPdfData } from '../pdf/RechnungPDF'
import { getLogoSignedUrl } from './angebotPdf'

export type { RechnungPdfData }

export interface GenerateRechnungPdfResult {
  signedUrl: string
  pdfStoragePath: string
  filename: string
}

export async function getRechnungPdfData(rechnungId: string): Promise<RechnungPdfData> {
  const { data, error } = await supabase
    .from('rechnungen')
    .select(`
      *,
      positionen(*),
      auftraege:auftrag_id(auftrag_nr, titel),
      betriebe:betrieb_id(*),
      kunden:kunde_id(firmenname, ansprechpartner, adresse, rechnungsadresse)
    `)
    .eq('id', rechnungId)
    .single()

  if (error) throw new Error(`Rechnungsdaten konnten nicht geladen werden: ${error.message}`)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = data as any
  const positionen = ((r.positionen as unknown[]) ?? []).sort(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (x: any, y: any) => x.position_nr - y.position_nr
  )

  return {
    rechnung: { ...r, positionen },
    betrieb: r.betriebe,
    auftrag: r.auftraege ?? null,
    kunde: r.kunden ?? { firmenname: '' },
  }
}

export async function generateAndStoreRechnungPdf(
  data: RechnungPdfData,
  logoDataUrl?: string
): Promise<GenerateRechnungPdfResult> {
  const { id: rechnungId, rechnung_nr } = data.rechnung
  const betriebId = data.betrieb.id

  const pdfData: RechnungPdfData = { ...data, logoDataUrl }

  // 1. Render to Blob (client-side)
  const blob = await pdf(createElement(RechnungPDF, { data: pdfData })).toBlob()

  // 2. Upload to rechnung-pdfs bucket
  const storagePath = `${betriebId}/${rechnungId}.pdf`
  const { error: uploadError } = await supabase.storage
    .from('rechnung-pdfs')
    .upload(storagePath, blob, { contentType: 'application/pdf', upsert: true })

  if (uploadError) throw new Error(`PDF-Upload fehlgeschlagen: ${uploadError.message}`)

  // 3. Persist storage path on the rechnung row
  const { error: updateError } = await supabase
    .from('rechnungen')
    .update({ pdf_storage_path: storagePath })
    .eq('id', rechnungId)

  if (updateError) throw new Error(`PDF-Pfad konnte nicht gespeichert werden: ${updateError.message}`)

  // 4. Upsert dokumente entry for this rechnung PDF
  const { data: existingDoc } = await supabase
    .from('dokumente')
    .select('id')
    .eq('betrieb_id', betriebId)
    .eq('storage_path', storagePath)
    .single()

  const filename = `Rechnung_${rechnung_nr.replace(/[/\\?%*:|"<>]/g, '-')}.pdf`

  if (existingDoc?.id) {
    await supabase.from('dokumente').update({
      dateiname: filename,
      storage_path: storagePath,
      bucket_name: 'rechnung-pdfs',
    }).eq('id', existingDoc.id)
  } else {
    await supabase.from('dokumente').insert({
      betrieb_id: betriebId,
      typ: 'rechnung',
      dateiname: filename,
      storage_path: storagePath,
      bucket_name: 'rechnung-pdfs',
      mime_type: 'application/pdf',
    })
  }

  // 5. Get signed URL for immediate viewing
  const { data: signed, error: signError } = await supabase.storage
    .from('rechnung-pdfs')
    .createSignedUrl(storagePath, 300)

  if (signError || !signed?.signedUrl) throw new Error('Download-Link konnte nicht erstellt werden.')

  return { signedUrl: signed.signedUrl, pdfStoragePath: storagePath, filename }
}

export async function getExistingRechnungPdfUrl(pdfStoragePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('rechnung-pdfs')
    .createSignedUrl(pdfStoragePath, 300)
  if (error || !data?.signedUrl) throw new Error('PDF konnte nicht geladen werden.')
  return data.signedUrl
}

export { getLogoSignedUrl }
