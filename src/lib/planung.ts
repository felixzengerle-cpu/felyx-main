import { supabase } from '../supabase'
import type {
  Mitarbeiter, MitarbeiterInsert, MitarbeiterUpdate,
  Zuweisung, ZuweisungInsert, ZuweisungUpdate, ZuweisungStatus,
  Abwesenheit, AbwesenheitInsert, AbwesenheitUpdate,
} from '../types/db'

// ── Extended types with joins ─────────────────────────────────────────────────

export interface ZuweisungMitDetails extends Zuweisung {
  mitarbeiter: Pick<Mitarbeiter, 'id' | 'vorname' | 'nachname' | 'farbe' | 'rolle'> | null
  auftraege: {
    id: string
    auftrag_nr: string
    titel: string
    einsatzadresse: string | null
    kunden: { firmenname: string; einsatzadresse_default: string | null } | null
  } | null
}

export interface MitarbeiterMitZuweisungen extends Mitarbeiter {
  aktiveZuweisungenAnzahl?: number
}

// ── Mitarbeiter ───────────────────────────────────────────────────────────────

export async function listMitarbeiter(filter: { aktiv?: boolean } = {}): Promise<Mitarbeiter[]> {
  let q = supabase.from('mitarbeiter').select('*').order('nachname').order('vorname')
  if (filter.aktiv !== undefined) q = q.eq('aktiv', filter.aktiv)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

export async function getMitarbeiter(id: string): Promise<Mitarbeiter | null> {
  const { data, error } = await supabase
    .from('mitarbeiter')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function createMitarbeiter(betriebId: string, payload: Omit<MitarbeiterInsert, 'betrieb_id'>): Promise<Mitarbeiter> {
  const { data, error } = await supabase
    .from('mitarbeiter')
    .insert({ ...payload, betrieb_id: betriebId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateMitarbeiter(id: string, payload: MitarbeiterUpdate): Promise<Mitarbeiter> {
  const { data, error } = await supabase
    .from('mitarbeiter')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function setMitarbeiterAktiv(id: string, aktiv: boolean): Promise<void> {
  const { error } = await supabase.from('mitarbeiter').update({ aktiv }).eq('id', id)
  if (error) throw error
}

// ── Zuweisungen ───────────────────────────────────────────────────────────────

const ZUWEISUNG_SELECT = '*, mitarbeiter:mitarbeiter_id(id,vorname,nachname,farbe,rolle), auftraege:auftrag_id(id,auftrag_nr,titel,einsatzadresse,kunden:kunde_id(firmenname,einsatzadresse_default))'

export async function listZuweisungen(filter: {
  startDate: string
  endDate: string
  mitarbeiterIds?: string[]
  status?: ZuweisungStatus[]
}): Promise<ZuweisungMitDetails[]> {
  let q = supabase
    .from('zuweisungen')
    .select(ZUWEISUNG_SELECT)
    .lte('start_date', filter.endDate)
    .gte('end_date', filter.startDate)
    .order('start_date')

  if (filter.mitarbeiterIds?.length) q = q.in('mitarbeiter_id', filter.mitarbeiterIds)
  if (filter.status?.length) q = q.in('status', filter.status)

  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as ZuweisungMitDetails[]
}

export async function listZuweisungenForAuftrag(auftragId: string): Promise<ZuweisungMitDetails[]> {
  const { data, error } = await supabase
    .from('zuweisungen')
    .select(ZUWEISUNG_SELECT)
    .eq('auftrag_id', auftragId)
    .order('start_date')
  if (error) throw error
  return (data ?? []) as ZuweisungMitDetails[]
}

export async function listZuweisungenForMitarbeiter(mitarbeiterId: string): Promise<ZuweisungMitDetails[]> {
  const { data, error } = await supabase
    .from('zuweisungen')
    .select(ZUWEISUNG_SELECT)
    .eq('mitarbeiter_id', mitarbeiterId)
    .order('start_date', { ascending: false })
  if (error) throw error
  return (data ?? []) as ZuweisungMitDetails[]
}

export async function createZuweisung(betriebId: string, payload: Omit<ZuweisungInsert, 'betrieb_id'>): Promise<Zuweisung> {
  const { data, error } = await supabase
    .from('zuweisungen')
    .insert({ ...payload, betrieb_id: betriebId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function createZuweisungenBulk(betriebId: string, payloads: Array<Omit<ZuweisungInsert, 'betrieb_id'>>): Promise<Zuweisung[]> {
  const { data, error } = await supabase
    .from('zuweisungen')
    .insert(payloads.map(p => ({ ...p, betrieb_id: betriebId })))
    .select()
  if (error) throw error
  return data ?? []
}

export async function updateZuweisung(id: string, payload: ZuweisungUpdate): Promise<Zuweisung> {
  const { data, error } = await supabase
    .from('zuweisungen')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteZuweisung(id: string): Promise<void> {
  const { error } = await supabase.from('zuweisungen').delete().eq('id', id)
  if (error) throw error
}

// ── Abwesenheiten ─────────────────────────────────────────────────────────────

export async function listAbwesenheiten(filter: {
  startDate: string
  endDate: string
  mitarbeiterIds?: string[]
}): Promise<Abwesenheit[]> {
  let q = supabase
    .from('abwesenheiten')
    .select('*')
    .lte('start_date', filter.endDate)
    .gte('end_date', filter.startDate)
    .order('start_date')

  if (filter.mitarbeiterIds?.length) q = q.in('mitarbeiter_id', filter.mitarbeiterIds)

  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

export async function listAbwesenheitenForMitarbeiter(mitarbeiterId: string): Promise<Abwesenheit[]> {
  const { data, error } = await supabase
    .from('abwesenheiten')
    .select('*')
    .eq('mitarbeiter_id', mitarbeiterId)
    .order('start_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createAbwesenheit(betriebId: string, payload: Omit<AbwesenheitInsert, 'betrieb_id'>): Promise<Abwesenheit> {
  const { data, error } = await supabase
    .from('abwesenheiten')
    .insert({ ...payload, betrieb_id: betriebId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateAbwesenheit(id: string, payload: AbwesenheitUpdate): Promise<Abwesenheit> {
  const { data, error } = await supabase
    .from('abwesenheiten')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteAbwesenheit(id: string): Promise<void> {
  const { error } = await supabase.from('abwesenheiten').delete().eq('id', id)
  if (error) throw error
}

// ── Count active assignments per employee ─────────────────────────────────────

export async function countAktiveZuweisungenPerMitarbeiter(): Promise<Record<string, number>> {
  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await supabase
    .from('zuweisungen')
    .select('mitarbeiter_id')
    .gte('end_date', today)
    .neq('status', 'storniert')
  if (error) throw error
  const counts: Record<string, number> = {}
  for (const row of data ?? []) {
    counts[row.mitarbeiter_id] = (counts[row.mitarbeiter_id] ?? 0) + 1
  }
  return counts
}
