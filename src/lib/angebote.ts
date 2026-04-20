import { supabase } from '../supabase'
import type { Angebot, AngebotInsert, AngebotUpdate, AngebotStatus, AngebotPosition, AngebotPositionInsert } from '../types/db'

export interface AngebotMitPositionen extends Angebot {
  angebot_positionen: AngebotPosition[]
}

export async function listAngebote(auftragId?: string): Promise<Angebot[]> {
  let q = supabase
    .from('angebote')
    .select('*, auftraege(auftrag_nr, kunden(firmenname))')
    .order('created_at', { ascending: false })
  if (auftragId) q = q.eq('auftrag_id', auftragId)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as Angebot[]
}

export async function getAngebotMitPositionen(id: string): Promise<AngebotMitPositionen | null> {
  const { data, error } = await supabase
    .from('angebote')
    .select('*, angebot_positionen(*)')
    .eq('id', id)
    .single()
  if (error) throw error
  const a = data as AngebotMitPositionen
  a.angebot_positionen = (a.angebot_positionen ?? []).sort((x, y) => x.position_nr - y.position_nr)
  return a
}

export async function createAngebot(betriebId: string, auftragId: string, payload: Omit<AngebotInsert, 'betrieb_id' | 'auftrag_id'>): Promise<Angebot> {
  // Never set angebot_nr — DB trigger generates it
  const { data, error } = await supabase
    .from('angebote')
    .insert({ ...payload, betrieb_id: betriebId, auftrag_id: auftragId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateAngebot(id: string, payload: AngebotUpdate): Promise<Angebot> {
  const { data, error } = await supabase
    .from('angebote')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

/** Updates status. Surfaces Postgres error message verbatim. */
export async function updateAngebotStatus(id: string, status: AngebotStatus): Promise<Angebot> {
  const { data, error } = await supabase
    .from('angebote')
    .update({ status })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function upsertPosition(
  angebotId: string,
  pos: { id?: string; position_nr: number; beschreibung: string; menge: number; einheit: string; einzelpreis: number }
): Promise<AngebotPosition> {
  // Never set gesamt — generated column
  const payload: AngebotPositionInsert & { id?: string } = {
    angebot_id: angebotId,
    position_nr: pos.position_nr,
    beschreibung: pos.beschreibung,
    menge: pos.menge,
    einheit: pos.einheit,
    einzelpreis: pos.einzelpreis,
  }
  if (pos.id) (payload as Record<string, unknown>).id = pos.id

  const { data, error } = await supabase
    .from('angebot_positionen')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deletePosition(id: string): Promise<void> {
  const { error } = await supabase.from('angebot_positionen').delete().eq('id', id)
  if (error) throw error
}

/** Batch-update position_nr values after reorder */
export async function reorderPositionen(positions: { id: string; position_nr: number }[]): Promise<void> {
  const updates = positions.map(p =>
    supabase.from('angebot_positionen').update({ position_nr: p.position_nr }).eq('id', p.id)
  )
  const results = await Promise.all(updates)
  const err = results.find(r => r.error)
  if (err?.error) throw err.error
}
