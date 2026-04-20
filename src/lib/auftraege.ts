import { supabase } from '../supabase'
import type { Auftrag, AuftragInsert, AuftragUpdate, AuftragStatus } from '../types/db'

export interface AuftragMitKunde extends Auftrag {
  kunden: { firmenname: string; ansprechpartner: string | null; email: string | null; telefon: string | null; einsatzadresse_default: string | null; adresse: string | null } | null
}

export async function listAuftraege(filters?: {
  kundeId?: string
  preistyp?: string
  statusList?: AuftragStatus[]
}): Promise<AuftragMitKunde[]> {
  let q = supabase
    .from('auftraege')
    .select('*, kunden(firmenname,ansprechpartner,email,telefon,einsatzadresse_default,adresse)')
    .order('updated_at', { ascending: false })

  if (filters?.kundeId) q = q.eq('kunde_id', filters.kundeId)
  if (filters?.preistyp) q = q.eq('preistyp', filters.preistyp)
  if (filters?.statusList?.length) q = q.in('status', filters.statusList)

  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as AuftragMitKunde[]
}

export async function getAuftrag(id: string): Promise<AuftragMitKunde | null> {
  const { data, error } = await supabase
    .from('auftraege')
    .select('*, kunden(firmenname,ansprechpartner,email,telefon,einsatzadresse_default,adresse)')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as AuftragMitKunde
}

export async function createAuftrag(betriebId: string, payload: Omit<AuftragInsert, 'betrieb_id'>): Promise<Auftrag> {
  // Never set auftrag_nr — DB trigger generates it
  const { data, error } = await supabase
    .from('auftraege')
    .insert({ ...payload, betrieb_id: betriebId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateAuftrag(id: string, payload: AuftragUpdate): Promise<Auftrag> {
  const { data, error } = await supabase
    .from('auftraege')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

/** Updates status. Surfaces Postgres error message verbatim on transition violations. */
export async function updateAuftragStatus(id: string, status: AuftragStatus): Promise<Auftrag> {
  const { data, error } = await supabase
    .from('auftraege')
    .update({ status })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteAuftrag(id: string): Promise<void> {
  const { error } = await supabase.from('auftraege').delete().eq('id', id)
  if (error) throw error
}

/** Group auftrag list into a map keyed by status for the Kanban board */
export function groupByStatus(auftraege: AuftragMitKunde[]): Record<AuftragStatus, AuftragMitKunde[]> {
  const groups: Partial<Record<AuftragStatus, AuftragMitKunde[]>> = {}
  for (const a of auftraege) {
    if (!groups[a.status]) groups[a.status] = []
    groups[a.status]!.push(a)
  }
  return groups as Record<AuftragStatus, AuftragMitKunde[]>
}
