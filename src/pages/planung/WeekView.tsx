import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { parseISO, differenceInDays, addDays, format } from 'date-fns'
import { de } from 'date-fns/locale'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor,
  useSensor, useSensors, closestCenter,
} from '@dnd-kit/core'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { AlertTriangle } from 'lucide-react'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave } from '../../tokens'
import { updateZuweisung } from '../../lib/planung'
import { checkAssignmentConflicts, formatConflictMessage } from '../../lib/conflicts'
import { useToast } from '../../components/Toast'
import { ZuweisungDrawer } from './ZuweisungDrawer'
import type { Mitarbeiter, Abwesenheit } from '../../types/db'
import type { ZuweisungMitDetails } from '../../lib/planung'

const ABWESENHEIT_TYP_LABEL: Record<string, string> = {
  urlaub: 'Urlaub', krank: 'Krank', fortbildung: 'Fortbildung', sonstiges: 'Sonstiges',
}

// Calculates block layout rows to handle vertical stacking of overlapping blocks
function layoutBlocks(blocks: Array<{ id: string; startIdx: number; endIdx: number }>) {
  const assignment: Record<string, number> = {}
  const rows: Array<Array<string>> = []
  for (const block of blocks) {
    let placed = false
    for (let r = 0; r < rows.length; r++) {
      const rowBlocks = rows[r].map(id => blocks.find(b => b.id === id)!)
      const lastInRow = rowBlocks[rowBlocks.length - 1]
      if (lastInRow && lastInRow.endIdx < block.startIdx) {
        rows[r].push(block.id)
        assignment[block.id] = r
        placed = true
        break
      }
    }
    if (!placed) {
      assignment[block.id] = rows.length
      rows.push([block.id])
    }
  }
  return { rowAssignment: assignment, totalRows: Math.max(1, rows.length) }
}

// ── Droppable day cell ────────────────────────────────────────────────────────
function DroppableCell({ id, dayIndex, isToday }: { id: string; dayIndex: number; isToday: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{
        position: 'absolute',
        left: `${(dayIndex / 7) * 100}%`,
        width: `${(1 / 7) * 100}%`,
        top: 0, bottom: 0,
        background: isOver ? 'rgba(17,185,129,0.08)' : isToday ? 'rgba(17,185,129,0.04)' : 'transparent',
        borderRight: `1px solid ${C.border}`,
        transition: 'background 0.1s',
      }}
    />
  )
}

// ── Assignment block ──────────────────────────────────────────────────────────
interface AssignmentBlockProps {
  z: ZuweisungMitDetails
  weekStart: Date
  rowIndex: number
  totalRows: number
  hasConflict: boolean
  onClick: () => void
  onDblClick: () => void
}

function AssignmentBlock({ z, weekStart, rowIndex, totalRows, hasConflict, onClick, onDblClick }: AssignmentBlockProps) {
  const [showTooltip, setShowTooltip] = useState(false)
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `zuweisung:${z.id}`,
    data: { type: 'zuweisung', zuweisung: z },
  })

  const startD = parseISO(z.start_date)
  const endD = parseISO(z.end_date)
  const weekEnd = addDays(weekStart, 6)

  const startIdx = Math.max(0, differenceInDays(startD, weekStart))
  const endIdx = Math.min(6, differenceInDays(endD, weekStart))
  if (endIdx < 0 || startIdx > 6) return null

  const BLOCK_H = 32
  const GAP = 4
  const PADDING_TOP = 4

  const topPx = PADDING_TOP + rowIndex * (BLOCK_H + GAP)
  const leftPct = `${(startIdx / 7) * 100}%`
  const widthPct = `${((endIdx - startIdx + 1) / 7) * 100}%`

  const farbe = z.mitarbeiter?.farbe ?? '#6366f1'
  const bgColor = farbe + 'b3'
  const borderColor = hasConflict ? C.red : 'transparent'

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={e => { e.stopPropagation(); onClick() }}
      onDoubleClick={e => { e.stopPropagation(); onDblClick() }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      style={{
        position: 'absolute',
        left: leftPct,
        width: widthPct,
        top: topPx,
        height: BLOCK_H,
        background: bgColor,
        border: `2px solid ${borderColor}`,
        borderRadius: 6,
        zIndex: isDragging ? 50 : 2,
        cursor: 'grab',
        overflow: 'hidden',
        transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined,
        transition: isDragging ? 'none' : 'transform 0.1s',
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px',
        gap: 4,
        userSelect: 'none',
      }}
    >
      <span style={{ fontSize: 11, color: '#fff', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: 0.9 }}>
        {z.auftraege?.auftrag_nr} {z.auftraege?.titel}
      </span>
      {hasConflict && <AlertTriangle size={11} style={{ color: C.red, flexShrink: 0 }} />}

      {/* Tooltip */}
      {showTooltip && !isDragging && (
        <div
          onMouseEnter={() => setShowTooltip(true)}
          style={{
            position: 'absolute', top: '100%', left: 0, marginTop: 4, zIndex: 100,
            background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
            padding: '10px 14px', minWidth: 220, maxWidth: 300, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13, color: C.text, marginBottom: 4 }}>
            {z.auftraege?.titel}
          </div>
          {z.auftraege?.kunden && (
            <div style={{ fontSize: 12, color: C.muted }}>{z.auftraege.kunden.firmenname}</div>
          )}
          {z.auftraege?.einsatzadresse && (
            <div style={{ fontSize: 12, color: C.muted }}>{z.auftraege.einsatzadresse}</div>
          )}
          {z.notizen && (
            <div style={{ fontSize: 12, color: C.muted, marginTop: 4, fontStyle: 'italic' }}>{z.notizen}</div>
          )}
          <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>
            {format(startD, 'dd.MM.', { locale: de })} – {format(endD, 'dd.MM.yyyy', { locale: de })}
          </div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Doppelklick → Auftrag öffnen</div>
        </div>
      )}
    </div>
  )
}

// ── Absence block ─────────────────────────────────────────────────────────────
function AbsenceBlock({ ab, weekStart, rowIndex, totalAssignmentRows }: {
  ab: Abwesenheit; weekStart: Date; rowIndex: number; totalAssignmentRows: number
}) {
  const [showTooltip, setShowTooltip] = useState(false)

  const startD = parseISO(ab.start_date)
  const endD = parseISO(ab.end_date)
  const startIdx = Math.max(0, differenceInDays(startD, weekStart))
  const endIdx = Math.min(6, differenceInDays(endD, weekStart))
  if (endIdx < 0 || startIdx > 6) return null

  return (
    <div
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      style={{
        position: 'absolute',
        left: `${(startIdx / 7) * 100}%`,
        width: `${((endIdx - startIdx + 1) / 7) * 100}%`,
        top: 4,
        height: Math.max(32, totalAssignmentRows * 36 + 4),
        zIndex: 3,
        borderRadius: 6,
        border: '1.5px solid rgba(100,116,139,0.6)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(100,116,139,0.15) 6px, rgba(100,116,139,0.15) 12px)',
        backgroundColor: 'rgba(30,40,55,0.7)',
        cursor: 'default',
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: '0.04em', padding: '0 6px', textAlign: 'center' }}>
        {ABWESENHEIT_TYP_LABEL[ab.typ] ?? ab.typ}
      </span>
      {showTooltip && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, marginTop: 4, zIndex: 100,
          background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
          padding: '10px 14px', minWidth: 180, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          pointerEvents: 'none',
        }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.text }}>
            {ABWESENHEIT_TYP_LABEL[ab.typ]}
          </div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
            {format(startD, 'dd.MM.', { locale: de })} – {format(endD, 'dd.MM.yyyy', { locale: de })}
          </div>
          {ab.notizen && <div style={{ fontSize: 12, color: C.muted, marginTop: 4, fontStyle: 'italic' }}>{ab.notizen}</div>}
          <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
            Status: {ab.status === 'genehmigt' ? 'Genehmigt' : ab.status === 'beantragt' ? 'Beantragt' : 'Abgelehnt'}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main WeekView ─────────────────────────────────────────────────────────────
interface Props {
  weekDays: Date[]
  employees: Mitarbeiter[]
  zuweisungen: ZuweisungMitDetails[]
  abwesenheiten: Abwesenheit[]
  onRefresh: () => void
}

export function WeekView({ weekDays, employees, zuweisungen, abwesenheiten, onRefresh }: Props) {
  const navigate = useNavigate()
  const toast = useToast()
  const today = new Date().toISOString().slice(0, 10)

  const [editingZuweisung, setEditingZuweisung] = useState<ZuweisungMitDetails | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [conflictWarning, setConflictWarning] = useState<{ message: string; payload: any } | null>(null)

  const weekStart = weekDays[0]
  const weekEnd = weekDays[6]

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } })
  )

  const NAME_COL_W = 140

  const empZuweisungen = useCallback((empId: string) =>
    zuweisungen.filter(z => z.mitarbeiter_id === empId && z.status !== 'storniert'),
    [zuweisungen]
  )

  const empAbwesenheiten = useCallback((empId: string) =>
    abwesenheiten.filter(a => a.mitarbeiter_id === empId),
    [abwesenheiten]
  )

  // Conflict IDs: assignment blocks that overlap an absence for the same employee
  const conflictZuweisungIds = new Set<string>()
  for (const emp of employees) {
    const empAbs = empAbwesenheiten(emp.id)
    const empZuw = empZuweisungen(emp.id)
    for (const ab of empAbs) {
      for (const z of empZuw) {
        // range overlap
        if (z.start_date <= ab.end_date && z.end_date >= ab.start_date) {
          conflictZuweisungIds.add(z.id)
        }
      }
    }
  }

  async function handleDragEnd(event: any) {
    const { active, over } = event
    setDraggingId(null)
    if (!over || !active) return

    const zuweisungId = (active.id as string).replace('zuweisung:', '')
    const zuweisung = zuweisungen.find(z => z.id === zuweisungId)
    if (!zuweisung) return

    const [newEmpId, newDayStr] = (over.id as string).split(':')
    const newDayIdx = parseInt(newDayStr)
    if (isNaN(newDayIdx)) return

    // Calculate offset from original start
    const originalStartIdx = Math.max(0, differenceInDays(parseISO(zuweisung.start_date), weekStart))
    const offset = newDayIdx - originalStartIdx
    const duration = differenceInDays(parseISO(zuweisung.end_date), parseISO(zuweisung.start_date))

    const newStart = addDays(parseISO(zuweisung.start_date), offset)
    const newEnd = addDays(newStart, duration)
    const newStartStr = format(newStart, 'yyyy-MM-dd')
    const newEndStr = format(newEnd, 'yyyy-MM-dd')

    const mitarbeiterId = newEmpId
    const mitarbeiterChanged = newEmpId !== zuweisung.mitarbeiter_id
    const datesChanged = newStartStr !== zuweisung.start_date || newEndStr !== zuweisung.end_date

    if (!mitarbeiterChanged && !datesChanged) return

    // Conflict check
    const conflicts = await checkAssignmentConflicts({
      mitarbeiterId,
      startDate: newStartStr,
      endDate: newEndStr,
      excludeZuweisungId: zuweisung.id,
    })
    const hasConflicts = conflicts.overlappingAssignments.length > 0 || conflicts.overlappingAbsences.length > 0

    const payload = { mitarbeiter_id: mitarbeiterId, start_date: newStartStr, end_date: newEndStr }

    if (hasConflicts) {
      const emp = employees.find(e => e.id === mitarbeiterId)
      const name = emp ? `${emp.vorname} ${emp.nachname}` : 'Mitarbeiter'
      const msg = formatConflictMessage(name, conflicts)
      setConflictWarning({ message: msg, payload: { id: zuweisung.id, ...payload } })
      return
    }

    await doUpdate(zuweisung.id, payload)
  }

  async function doUpdate(id: string, payload: any) {
    try {
      await updateZuweisung(id, payload)
      onRefresh()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
  }

  const BLOCK_H = 32
  const GAP = 4
  const PADDING = 8

  function calcRowHeight(empId: string) {
    const blocks = empZuweisungen(empId).map(z => {
      const si = Math.max(0, differenceInDays(parseISO(z.start_date), weekStart))
      const ei = Math.min(6, differenceInDays(parseISO(z.end_date), weekStart))
      return { id: z.id, startIdx: si, endIdx: ei }
    }).filter(b => b.endIdx >= 0 && b.startIdx <= 6)
    const { totalRows } = layoutBlocks(blocks)
    return Math.max(44, PADDING + totalRows * (BLOCK_H + GAP) + PADDING)
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={e => setDraggingId(e.active.id as string)}
        onDragEnd={handleDragEnd}
      >
        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 700 }}>
            {/* Header row */}
            <div style={{ display: 'grid', gridTemplateColumns: `${NAME_COL_W}px 1fr`, borderBottom: `1px solid ${C.border}` }}>
              <div style={{ padding: '8px 12px', fontSize: 11, color: C.muted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                {weekDays.map((day, i) => {
                  const dateStr = format(day, 'yyyy-MM-dd')
                  const isToday = dateStr === today
                  const dayName = format(day, 'EEE', { locale: de })
                  const dayNum = format(day, 'dd.MM.', { locale: de })
                  return (
                    <div key={i} style={{
                      padding: '8px 6px', textAlign: 'center',
                      borderRight: i < 6 ? `1px solid ${C.border}` : 'none',
                      background: isToday ? 'rgba(17,185,129,0.08)' : 'transparent',
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: isToday ? C.green : C.muted, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {dayName}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: isToday ? C.green : C.text, marginTop: 2 }}>
                        {dayNum}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Employee rows */}
            {employees.map((emp, empIdx) => {
              const rowH = calcRowHeight(emp.id)
              const empZuw = empZuweisungen(emp.id)
              const empAbs = empAbwesenheiten(emp.id)

              const blockData = empZuw.map(z => {
                const si = Math.max(0, differenceInDays(parseISO(z.start_date), weekStart))
                const ei = Math.min(6, differenceInDays(parseISO(z.end_date), weekStart))
                return { id: z.id, startIdx: si, endIdx: ei }
              }).filter(b => b.endIdx >= 0 && b.startIdx <= 6)
              const { rowAssignment, totalRows } = layoutBlocks(blockData)

              return (
                <div
                  key={emp.id}
                  style={{ display: 'grid', gridTemplateColumns: `${NAME_COL_W}px 1fr`, borderBottom: `1px solid ${C.border}` }}
                >
                  {/* Employee name cell */}
                  <div style={{
                    padding: '8px 12px', display: 'flex', alignItems: 'flex-start', gap: 8,
                    borderRight: `1px solid ${C.border}`, background: empIdx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                    minHeight: rowH,
                  }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: emp.farbe, flexShrink: 0, marginTop: 3 }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 100 }}>
                        {emp.vorname} {emp.nachname}
                      </div>
                      <div style={{ fontSize: 11, color: C.muted }}>
                        {emp.rolle === 'meister' ? 'Meister' : emp.rolle === 'geselle' ? 'Geselle' : emp.rolle === 'azubi' ? 'Azubi' : 'Hilfskraft'}
                      </div>
                    </div>
                  </div>

                  {/* Calendar area */}
                  <div style={{ position: 'relative', minHeight: rowH }}>
                    {/* Droppable day cells */}
                    {weekDays.map((day, i) => {
                      const dateStr = format(day, 'yyyy-MM-dd')
                      return (
                        <DroppableCell
                          key={i}
                          id={`${emp.id}:${i}`}
                          dayIndex={i}
                          isToday={dateStr === today}
                        />
                      )
                    })}

                    {/* Absence blocks (rendered first, zIndex 3, overlays assignments) */}
                    {empAbs.map(ab => (
                      <AbsenceBlock
                        key={ab.id}
                        ab={ab}
                        weekStart={weekStart}
                        rowIndex={0}
                        totalAssignmentRows={totalRows}
                      />
                    ))}

                    {/* Assignment blocks */}
                    {empZuw.map(z => {
                      const row = rowAssignment[z.id] ?? 0
                      return (
                        <AssignmentBlock
                          key={z.id}
                          z={z}
                          weekStart={weekStart}
                          rowIndex={row}
                          totalRows={totalRows}
                          hasConflict={conflictZuweisungIds.has(z.id)}
                          onClick={() => setEditingZuweisung(z)}
                          onDblClick={() => z.auftraege && navigate(`/auftraege/${z.auftraege.id}`)}
                        />
                      )
                    })}

                    {/* Today vertical line */}
                    {weekDays.some(d => format(d, 'yyyy-MM-dd') === today) && (() => {
                      const todayIdx = weekDays.findIndex(d => format(d, 'yyyy-MM-dd') === today)
                      return (
                        <div style={{
                          position: 'absolute',
                          left: `calc(${((todayIdx + 0.5) / 7) * 100}%)`,
                          top: 0, bottom: 0, width: 2,
                          background: C.green, opacity: 0.6, zIndex: 1, pointerEvents: 'none',
                        }} />
                      )
                    })()}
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

        <DragOverlay>
          {draggingId && (() => {
            const id = draggingId.replace('zuweisung:', '')
            const z = zuweisungen.find(x => x.id === id)
            if (!z) return null
            return (
              <div style={{
                background: (z.mitarbeiter?.farbe ?? '#6366f1') + 'cc',
                borderRadius: 6, padding: '4px 10px', fontSize: 12, color: '#fff', fontWeight: 600,
                boxShadow: '0 8px 24px rgba(0,0,0,0.4)', opacity: 0.9,
              }}>
                {z.auftraege?.titel}
              </div>
            )
          })()}
        </DragOverlay>
      </DndContext>

      {/* Edit drawer */}
      {editingZuweisung && (
        <ZuweisungDrawer
          existing={editingZuweisung}
          onSaved={() => { setEditingZuweisung(null); onRefresh() }}
          onClose={() => setEditingZuweisung(null)}
        />
      )}

      {/* Conflict warning on drag */}
      {conflictWarning && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: R + 4, padding: 28, maxWidth: 440, width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
              <AlertTriangle size={22} style={{ color: C.orange, flexShrink: 0, marginTop: 2 }} />
              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: C.text }}>Terminkonflikt</h3>
                <p style={{ margin: 0, fontSize: 14, color: C.muted, lineHeight: 1.5 }}>{conflictWarning.message}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setConflictWarning(null)} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
                Abbrechen
              </button>
              <button
                onClick={() => { const { id, ...p } = conflictWarning.payload; doUpdate(id, p); setConflictWarning(null) }}
                style={{ ...btn(), background: C.orange, boxShadow: 'none' }}
              >
                Trotzdem speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
