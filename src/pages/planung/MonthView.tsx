import { useState } from 'react'
import { parseISO, differenceInDays, format, getDaysInMonth, startOfMonth, addDays, getISOWeek } from 'date-fns'
import { de } from 'date-fns/locale'
import { C, R } from '../../tokens'
import { ZuweisungDrawer } from './ZuweisungDrawer'
import type { Mitarbeiter, Abwesenheit } from '../../types/db'
import type { ZuweisungMitDetails } from '../../lib/planung'

const ABWESENHEIT_TYP_LABEL: Record<string, string> = {
  urlaub: 'Urlaub', krank: 'Krank', fortbildung: 'Fortbildung', sonstiges: 'Sonstiges',
}

interface Props {
  currentDate: Date
  employees: Mitarbeiter[]
  zuweisungen: ZuweisungMitDetails[]
  abwesenheiten: Abwesenheit[]
  onRefresh: () => void
}

export function MonthView({ currentDate, employees, zuweisungen, abwesenheiten, onRefresh }: Props) {
  const [editingZuweisung, setEditingZuweisung] = useState<ZuweisungMitDetails | null>(null)
  const today = new Date().toISOString().slice(0, 10)

  const monthStart = startOfMonth(currentDate)
  const totalDays = getDaysInMonth(currentDate)
  const days = Array.from({ length: totalDays }, (_, i) => addDays(monthStart, i))

  // Group days by KW for the header
  const weekGroups: Array<{ kw: number; days: Date[] }> = []
  for (const day of days) {
    const kw = getISOWeek(day)
    const last = weekGroups[weekGroups.length - 1]
    if (last && last.kw === kw) {
      last.days.push(day)
    } else {
      weekGroups.push({ kw, days: [day] })
    }
  }

  const DAY_W = 24 // px per day column
  const NAME_COL_W = 130

  function empBlocks(empId: string, type: 'zuweisungen' | 'abwesenheiten') {
    if (type === 'zuweisungen') {
      return zuweisungen.filter(z => z.mitarbeiter_id === empId && z.status !== 'storniert')
    } else {
      return abwesenheiten.filter(a => a.mitarbeiter_id === empId) as any[]
    }
  }

  return (
    <>
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: NAME_COL_W + totalDays * DAY_W }}>

          {/* KW header */}
          <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, paddingLeft: NAME_COL_W }}>
            {weekGroups.map(wg => (
              <div key={wg.kw} style={{ width: wg.days.length * DAY_W, flexShrink: 0, borderRight: `1px solid ${C.border}`, padding: '3px 4px', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                KW {wg.kw}
              </div>
            ))}
          </div>

          {/* Day headers */}
          <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, paddingLeft: NAME_COL_W }}>
            {days.map((day, i) => {
              const dateStr = format(day, 'yyyy-MM-dd')
              const isToday = dateStr === today
              const isWeekend = day.getDay() === 0 || day.getDay() === 6
              return (
                <div key={i} style={{
                  width: DAY_W, flexShrink: 0, textAlign: 'center', padding: '3px 0',
                  borderRight: `1px solid ${C.border}`,
                  background: isToday ? 'rgba(17,185,129,0.12)' : isWeekend ? 'rgba(255,255,255,0.03)' : 'transparent',
                }}>
                  <div style={{ fontSize: 10, fontWeight: isToday ? 700 : 400, color: isToday ? C.green : C.muted }}>
                    {format(day, 'd')}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Employee rows */}
          {employees.map((emp, empIdx) => {
            const empZuw = zuweisungen.filter(z => z.mitarbeiter_id === emp.id && z.status !== 'storniert')
            const empAbs = abwesenheiten.filter(a => a.mitarbeiter_id === emp.id)
            const ROW_H = 40

            return (
              <div key={emp.id} style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, height: ROW_H }}>
                {/* Name */}
                <div style={{
                  width: NAME_COL_W, flexShrink: 0, padding: '0 10px', display: 'flex', alignItems: 'center', gap: 6,
                  borderRight: `1px solid ${C.border}`, background: empIdx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: emp.farbe, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {emp.vorname} {emp.nachname}
                  </span>
                </div>

                {/* Calendar area */}
                <div style={{ position: 'relative', flex: 1, height: ROW_H }}>
                  {/* Day cells */}
                  {days.map((day, i) => {
                    const dateStr = format(day, 'yyyy-MM-dd')
                    const isToday = dateStr === today
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6
                    return (
                      <div key={i} style={{
                        position: 'absolute',
                        left: i * DAY_W, width: DAY_W, top: 0, bottom: 0,
                        borderRight: `1px solid ${C.border}`,
                        background: isToday ? 'rgba(17,185,129,0.06)' : isWeekend ? 'rgba(255,255,255,0.02)' : 'transparent',
                      }} />
                    )
                  })}

                  {/* Assignment color bars */}
                  {empZuw.map(z => {
                    const startD = parseISO(z.start_date)
                    const endD = parseISO(z.end_date)
                    const startIdx = Math.max(0, differenceInDays(startD, monthStart))
                    const endIdx = Math.min(totalDays - 1, differenceInDays(endD, monthStart))
                    if (endIdx < 0 || startIdx >= totalDays) return null
                    return (
                      <div
                        key={z.id}
                        title={`${z.auftraege?.auftrag_nr} ${z.auftraege?.titel}`}
                        onClick={() => setEditingZuweisung(z)}
                        style={{
                          position: 'absolute',
                          left: startIdx * DAY_W + 1,
                          width: (endIdx - startIdx + 1) * DAY_W - 2,
                          top: 6, height: 28,
                          background: (emp.farbe) + 'b3',
                          borderRadius: 4, zIndex: 2, cursor: 'pointer',
                          display: 'flex', alignItems: 'center', overflow: 'hidden',
                        }}
                      />
                    )
                  })}

                  {/* Absence bars (prominent) */}
                  {empAbs.map(a => {
                    const startD = parseISO(a.start_date)
                    const endD = parseISO(a.end_date)
                    const startIdx = Math.max(0, differenceInDays(startD, monthStart))
                    const endIdx = Math.min(totalDays - 1, differenceInDays(endD, monthStart))
                    if (endIdx < 0 || startIdx >= totalDays) return null
                    const w = (endIdx - startIdx + 1) * DAY_W - 2
                    return (
                      <div
                        key={a.id}
                        title={`${ABWESENHEIT_TYP_LABEL[a.typ]} (${a.status})`}
                        style={{
                          position: 'absolute',
                          left: startIdx * DAY_W + 1,
                          width: w,
                          top: 4, height: 32,
                          borderRadius: 4, zIndex: 3,
                          border: '1.5px solid rgba(100,116,139,0.5)',
                          backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 5px, rgba(100,116,139,0.2) 5px, rgba(100,116,139,0.2) 10px)',
                          backgroundColor: 'rgba(25,35,50,0.8)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                        }}
                      >
                        {w > 40 && (
                          <span style={{ fontSize: 10, fontWeight: 700, color: C.muted, whiteSpace: 'nowrap' }}>
                            {ABWESENHEIT_TYP_LABEL[a.typ]}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}

          {employees.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', color: C.muted }}>
              Keine Mitarbeiter gefunden.
            </div>
          )}
        </div>
      </div>

      {editingZuweisung && (
        <ZuweisungDrawer
          existing={editingZuweisung}
          onSaved={() => { setEditingZuweisung(null); onRefresh() }}
          onClose={() => setEditingZuweisung(null)}
        />
      )}
    </>
  )
}
