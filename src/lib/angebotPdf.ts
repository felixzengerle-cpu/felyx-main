import { createElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import { supabase } from '../supabase'
import { AngebotPDF } from '../pdf/AngebotPDF'
import type { AngebotPdfData } from '../pdf/AngebotPDF'

export type { AngebotPdfData }

export interface GeneratePdfResult {
  signedUrl: string
  pdfStoragePath: string
  filename: string
}

/** Fetches all data needed to render the PDF for a given angebot ID. */
export async function getAngebotPdfData(angebotId: string): Promise<AngebotPdfData> {
  const { data, error } = await supabase
    .from('angebote')
    .select(`
      *,
      angebot_positionen(*),
      auftraege:auftrag_id(
        auftrag_nr, titel, einsatzadresse,
        kunden:kunde_id(firmenname, ansprechpartner, adresse, rechnungsadresse)
      ),
      betriebe:betrieb_id(*)
    `)
    .eq('id', angebotId)
    .single()

  if (error) throw new Error(`Angebotsdaten konnten nicht geladen werden: ${error.message}`)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const a = data as any
  const positionen = ((a.angebot_positionen as unknown[]) ?? []).sort(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (x: any, y: any) => x.position_nr - y.position_nr
  )

  return {
    angebot: { ...a, angebot_positionen: positionen },
    betrieb: a.betriebe,
    auftrag: a.auftraege,
    kunde: a.auftraege?.kunden ?? { firmenname: '' },
  }
}

/** Downloads the logo from Supabase Storage and returns a signed URL (60s). */
export async function getLogoSignedUrl(logoPath: string): Promise<string | undefined> {
  try {
    const { data, error } = await supabase.storage
      .from('betriebe-assets')
      .createSignedUrl(logoPath, 60)
    if (error || !data?.signedUrl) return undefined
    return data.signedUrl
  } catch {
    return undefined
  }
}

/** Generates the PDF blob, uploads it to Storage, and returns a signed download URL (5 min). */
export async function generateAndStorePdf(data: AngebotPdfData): Promise<GeneratePdfResult> {
  const { id: angebotId, angebot_nr } = data.angebot
  const betriebId = data.betrieb.id

  // 1. Render to Blob (client-side)
  const blob = await pdf(createElement(AngebotPDF, { data })).toBlob()

  // 2. Upload to angebot-pdfs bucket — upsert so re-generation overwrites
  const storagePath = `${betriebId}/${angebotId}.pdf`
  const { error: uploadError } = await supabase.storage
    .from('angebot-pdfs')
    .upload(storagePath, blob, { contentType: 'application/pdf', upsert: true })

  if (uploadError) throw new Error(`PDF-Upload fehlgeschlagen: ${uploadError.message}`)

  // 3. Persist storage path on the angebot row
  const { error: updateError } = await supabase
    .from('angebote')
    .update({ pdf_storage_path: storagePath })
    .eq('id', angebotId)

  if (updateError) throw new Error(`PDF-Pfad konnte nicht gespeichert werden: ${updateError.message}`)

  // 4. Get signed URL valid for 5 minutes for immediate download
  const { data: signed, error: signError } = await supabase.storage
    .from('angebot-pdfs')
    .createSignedUrl(storagePath, 300)

  if (signError || !signed?.signedUrl) throw new Error('Download-Link konnte nicht erstellt werden.')

  const filename = `Angebot_${angebot_nr.replace(/[/\\?%*:|"<>]/g, '-')}.pdf`

  return { signedUrl: signed.signedUrl, pdfStoragePath: storagePath, filename }
}

/** Re-downloads an existing PDF using a fresh signed URL (5 min). */
export async function getExistingPdfUrl(pdfStoragePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('angebot-pdfs')
    .createSignedUrl(pdfStoragePath, 300)
  if (error || !data?.signedUrl) throw new Error('PDF konnte nicht geladen werden.')
  return data.signedUrl
}
