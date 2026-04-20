import { supabase } from '../supabase'

interface ConflictResult {
  overlappingAssignments: Array<{
    id: string
    auftragNr: string
    auftragTitel: string
    mitarbeiterName: string
    startDate: string
    endDate: string
  }>
  overlappingAbsences: Array<{
    id: string
    typ: string
    startDate: string
    endDate: string
  }>
}

export async function checkAssignmentConflicts(params: {
  mitarbeiterId: string
  startDate: string
  endDate: string
  excludeZuweisungId?: string
}): Promise<ConflictResult> {
  const { mitarbeiterId, startDate, endDate, excludeZuweisungId } = params

  // Range overlap: A.start <= B.end AND A.end >= B.start
  let zuweisungQuery = supabase
    .from('zuweisungen')
    .select('id, start_date, end_date, auftraege:auftrag_id(auftrag_nr, titel), mitarbeiter:mitarbeiter_id(vorname, nachname)')
    .eq('mitarbeiter_id', mitarbeiterId)
    .neq('status', 'storniert')
    .lte('start_date', endDate)
    .gte('end_date', startDate)

  if (excludeZuweisungId) {
    zuweisungQuery = zuweisungQuery.neq('id', excludeZuweisungId)
  }

  const abwesenheitQuery = supabase
    .from('abwesenheiten')
    .select('id, typ, start_date, end_date')
    .eq('mitarbeiter_id', mitarbeiterId)
    .lte('start_date', endDate)
    .gte('end_date', startDate)

  const [{ data: zData, error: zErr }, { data: aData, error: aErr }] = await Promise.all([
    zuweisungQuery,
    abwesenheitQuery,
  ])

  if (zErr) throw zErr
  if (aErr) throw aErr

  return {
    overlappingAssignments: (zData ?? []).map((z: any) => ({
      id: z.id,
      auftragNr: z.auftraege?.auftrag_nr ?? '',
      auftragTitel: z.auftraege?.titel ?? '',
      mitarbeiterName: z.mitarbeiter ? `${z.mitarbeiter.vorname} ${z.mitarbeiter.nachname}` : '',
      startDate: z.start_date,
      endDate: z.end_date,
    })),
    overlappingAbsences: (aData ?? []).map((a: any) => ({
      id: a.id,
      typ: a.typ,
      startDate: a.start_date,
      endDate: a.end_date,
    })),
  }
}

// Check conflicts for multiple employees at once (for bulk create)
export async function checkConflictsForMany(params: Array<{
  mitarbeiterId: string
  mitarbeiterName: string
  startDate: string
  endDate: string
}>): Promise<Array<{
  mitarbeiterName: string
  conflicts: ConflictResult
}>> {
  const results = await Promise.all(
    params.map(async p => ({
      mitarbeiterName: p.mitarbeiterName,
      conflicts: await checkAssignmentConflicts({
        mitarbeiterId: p.mitarbeiterId,
        startDate: p.startDate,
        endDate: p.endDate,
      }),
    }))
  )
  return results.filter(r => r.conflicts.overlappingAssignments.length > 0 || r.conflicts.overlappingAbsences.length > 0)
}

// Format conflict message in German
export function formatConflictMessage(
  mitarbeiterName: string,
  conflicts: ConflictResult
): string {
  const parts: string[] = []
  for (const a of conflicts.overlappingAssignments) {
    parts.push(`auf "${a.auftragTitel}" (${a.auftragNr}) zugewiesen`)
  }
  for (const ab of conflicts.overlappingAbsences) {
    const typLabel: Record<string, string> = {
      urlaub: 'im Urlaub',
      krank: 'krank gemeldet',
      fortbildung: 'in Fortbildung',
      sonstiges: 'abwesend',
    }
    parts.push(typLabel[ab.typ] ?? 'abwesend')
  }
  return `${mitarbeiterName} ist in diesem Zeitraum bereits ${parts.join(' und ')}.`
}
