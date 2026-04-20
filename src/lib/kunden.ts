import { supabase } from '../supabase'
import type { Kunde, KundeInsert, KundeUpdate } from '../types/db'

export async function listKunden(): Promise<Kunde[]> {
  const { data, error } = await supabase
    .from('kunden')
    .select('*')
    .order('firmenname')
  if (error) throw error
  return data ?? []
}

export async function getKunde(id: string): Promise<Kunde | null> {
  const { data, error } = await supabase
    .from('kunden')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function createKunde(betriebId: string, payload: Omit<KundeInsert, 'betrieb_id'>): Promise<Kunde> {
  const { data, error } = await supabase
    .from('kunden')
    .insert({ ...payload, betrieb_id: betriebId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateKunde(id: string, payload: KundeUpdate): Promise<Kunde> {
  const { data, error } = await supabase
    .from('kunden')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function setKundeAktiv(id: string, aktiv: boolean): Promise<void> {
  const { error } = await supabase
    .from('kunden')
    .update({ aktiv, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

/** Count open jobs per customer: status NOT IN (abgeschlossen, bezahlt, storniert) */
export async function getOffeneAuftraegeCount(kundeId: string): Promise<number> {
  const { count, error } = await supabase
    .from('auftraege')
    .select('id', { count: 'exact', head: true })
    .eq('kunde_id', kundeId)
    .not('status', 'in', '("abgeschlossen","bezahlt","storniert")')
  if (error) return 0
  return count ?? 0
}
