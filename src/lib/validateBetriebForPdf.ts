import type { Betrieb } from '../types/db'

export interface PdfValidationResult {
  ok: boolean
  missing: string[]
}

export function validateBetriebForPdf(betrieb: Betrieb | null): PdfValidationResult {
  if (!betrieb) return { ok: false, missing: ['Betriebsdaten nicht geladen'] }

  const missing: string[] = []

  if (!betrieb.firmenname?.trim()) missing.push('Firmenname')
  if (!betrieb.strasse?.trim()) missing.push('Straße')
  if (!betrieb.plz?.trim()) missing.push('PLZ')
  if (!betrieb.ort?.trim()) missing.push('Ort')
  if (!betrieb.steuernummer?.trim() && !betrieb.ust_id?.trim()) missing.push('Steuernummer oder USt-IdNr.')
  if (!betrieb.bank_name?.trim()) missing.push('Bank')
  if (!betrieb.iban?.trim()) missing.push('IBAN')

  return { ok: missing.length === 0, missing }
}
