import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Users, CalendarDays } from 'lucide-react'
import {
  startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  addWeeks, subWeeks, addMonths, subMonths, addDays, subDays,
  format,
} from 'date-fns'
import { de } from 'date-fns/locale'
import { C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, card } from '../../tokens'
import { listMitarbeiter, listZuweisungen, listAbwesenheiten } from '../../lib/planung'
import { useViewPreference } from '../../lib/useViewPreference'
import { useToast } from '../../components/Toast'
import { WeekView } from './WeekView'
import { MonthView } from './MonthView'
import { DayView } from './DayView'
import { ZuweisungDrawer } from './ZuweisungDrawer'
import { AbwesenheitDrawer } from './AbwesenheitDrawer'
import type { Mitarbeiter, Abwesenheit, ZuweisungStatus } from '../../types/db'
import type { ZuweisungMitDetails } from '../../lib/planung'

type View = 'woche' | 'monat' | 'tag'

const DEFAULT_STATUSES: ZuweisungStatus[] = ['geplant', 'bestaetigt', 'abgeschlossen']

export default function PlanungPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [view, setView] = useViewPreference<View>('grundstein.planung.view', 'woche')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [employees, setEmployees] = useState<Mitarbeiter[]>([])
  const [allEmployees, setAllEmployees] = useState<Mitarbeiter[]>([])
  const [zuweisungen, setZuweisungen] = useState<ZuweisungMitDetails[]>([])
  const [abwesenheiten, setAbwesenheiten] = useState<Abwesenheit[]>([])
  const [loading, setLoading] = useState(true)

  // Filter state
  const [filteredEmpIds, setFilteredEmpIds] = useState<string[] | null>(null) // null = all
  const [filteredStatuses, setFilteredStatuses] = useState<ZuweisungStatus[]>(DEFAULT_STATUSES)
  const [showEmpFilter, setShowEmpFilter] = useState(false)

  // Drawer state
  const [showZuweisungDrawer, setShowZuweisungDrawer] = useState(false)
  const [showAbwesenheitDrawer, setShowAbwesenheitDrawer] = useState(false)

  function getDateRange() {
    if (view === 'woche') {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 })
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 })
      return { start: weekStart, end: weekEnd }
    } else if (view === 'monat') {
      return { start: startOfMonth(currentDate), end: endOfMonth(currentDate) }
    } else {
      return { start: currentDate, end: currentDate }
    }
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { start, end } = getDateRange()
      const startStr = format(start, 'yyyy-MM-dd')
      const endStr = format(end, 'yyyy-MM-dd')

      const mitarbeiterIds = filteredEmpIds ?? undefined

      const [empList, zList, aList] = await Promise.all([
        listMitarbeiter({ aktiv: true }),
        listZuweisungen({ startDate: startStr, endDate: endStr, mitarbeiterIds, status: filteredStatuses }),
        listAbwesenheiten({ startDate: startStr, endDate: endStr, mitarbeiterIds }),
      ])

      setAllEmployees(empList)
      setZuweisungen(zList)
      setAbwesenheiten(aList)

      // Filter displayed employees
      const displayed = filteredEmpIds
        ? empList.filter(e => filteredEmpIds.includes(e.id))
        : empList
      setEmployees(displayed)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    }
    setLoading(false)
  }, [view, currentDate, filteredEmpIds, filteredStatuses])

  useEffect(() => { load() }, [load])

  function goToday() { setCurrentDate(new Date()) }

  function goBack() {
    if (view === 'woche') setCurrentDate(d => subWeeks(d, 1))
    else if (view === 'monat') setCurrentDate(d => subMonths(d, 1))
    else setCurrentDate(d => subDays(d, 1))
  }

  function goForward() {
    if (view === 'woche') setCurrentDate(d => addWeeks(d, 1))
    else if (view === 'monat') setCurrentDate(d => addMonths(d, 1))
    else setCurrentDate(d => addDays(d, 1))
  }

  function getPeriodLabel() {
    if (view === 'woche') {
      const ws = startOfWeek(currentDate, { weekStartsOn: 1 })
      const we = endOfWeek(currentDate, { weekStartsOn: 1 })
      return `${format(ws, 'dd.MM.', { locale: de })} – ${format(we, 'dd.MM.yyyy', { locale: de })}`
    } else if (view === 'monat') {
      return format(currentDate, 'MMMM yyyy', { locale: de })
    } else {
      return format(currentDate, 'EEEE, dd. MMMM yyyy', { locale: de })
    }
  }

  function getWeekDays() {
    const ws = startOfWeek(currentDate, { weekStartsOn: 1 })
    return Array.from({ length: 7 }, (_, i) => addDays(ws, i))
  }

  function toggleEmpFilter(id: string) {
    setFilteredEmpIds(prev => {
      if (prev === null) {
        // Switch from "all" to "all except this one"
        return allEmployees.filter(e => e.id !== id).map(e => e.id)
      }
      if (prev.includes(id)) {
        const next = prev.filter(x => x !== id)
        return next.length === 0 ? null : next
      } else {
        return [...prev, id]
      }
    })
  }

  const VIEW_TABS: Array<{ value: View; label: string }> = [
    { value: 'woche', label: 'Woche' },
    { value: 'monat', label: 'Monat' },
    { value: 'tag',   label: 'Tag' },
  ]

  const STATUS_TOGGLES: Array<{ value: ZuweisungStatus; label: string }> = [
    { value: 'geplant',       label: 'Geplant' },
    { value: 'bestaetigt',    label: 'Bestätigt' },
    { value: 'abgeschlossen', label: 'Abgeschlossen' },
    { value: 'storniert',     label: 'Storniert' },
  ]

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', fontFamily: "'DM Sans',sans-serif" }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        {/* Today + Nav */}
        <button onClick={goToday} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
          Heute
        </button>
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={goBack} style={{ ...btnGhostStyle, padding: '8px 10px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <ChevronLeft size={16} />
          </button>
          <button onClick={goForward} style={{ ...btnGhostStyle, padding: '8px 10px' }} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Period label */}
        <span style={{ fontSize: 15, fontWeight: 700, color: C.text, minWidth: 200 }}>
          {getPeriodLabel()}
        </span>

        {/* View toggle */}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          {VIEW_TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => setView(tab.value)}
              style={{
                ...btnGhostStyle,
                color: view === tab.value ? C.green : C.muted,
                borderColor: view === tab.value ? C.green : C.border,
                background: view === tab.value ? 'rgba(17,185,129,0.08)' : 'transparent',
              }}
              onMouseEnter={btnGhostHover}
              onMouseLeave={btnGhostLeave}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CTAs */}
        <button onClick={() => setShowAbwesenheitDrawer(true)} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
          + Abwesenheit
        </button>
        <button onClick={() => setShowZuweisungDrawer(true)} style={btn()} onMouseEnter={btnHover} onMouseLeave={btnLeave}>
          <Plus size={15} /> Neue Zuweisung
        </button>
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        {/* Employee filter */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowEmpFilter(f => !f)}
            style={{
              ...btnGhostStyle,
              color: filteredEmpIds !== null ? C.green : C.muted,
              borderColor: filteredEmpIds !== null ? C.green : C.border,
            }}
            onMouseEnter={btnGhostHover}
            onMouseLeave={btnGhostLeave}
          >
            <Users size={14} />
            Mitarbeiter {filteredEmpIds !== null ? `(${filteredEmpIds.length}/${allEmployees.length})` : '(alle)'}
          </button>
          {showEmpFilter && (
            <div style={{
              position: 'absolute', top: '100%', left: 0, marginTop: 4, zIndex: 50,
              background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R,
              minWidth: 220, maxHeight: 280, overflowY: 'auto',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            }}>
              <div style={{ padding: '8px 12px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Mitarbeiter</span>
                <button
                  onClick={() => setFilteredEmpIds(null)}
                  style={{ fontSize: 11, color: C.green, background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}
                >
                  Alle
                </button>
              </div>
              {allEmployees.map(emp => {
                const checked = filteredEmpIds === null || filteredEmpIds.includes(emp.id)
                return (
                  <label key={emp.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleEmpFilter(emp.id)}
                      style={{ accentColor: C.green }}
                    />
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: emp.farbe }} />
                    <span style={{ fontSize: 13, color: C.text }}>{emp.vorname} {emp.nachname}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        {/* Status filter */}
        <div style={{ display: 'flex', gap: 6 }}>
          {STATUS_TOGGLES.map(s => {
            const active = filteredStatuses.includes(s.value)
            return (
              <button
                key={s.value}
                onClick={() => setFilteredStatuses(prev =>
                  prev.includes(s.value) ? prev.filter(x => x !== s.value) : [...prev, s.value]
                )}
                style={{
                  ...btnGhostStyle,
                  padding: '6px 12px', fontSize: 12,
                  color: active ? C.green : C.muted,
                  borderColor: active ? C.green : C.border,
                  background: active ? 'rgba(17,185,129,0.08)' : 'transparent',
                }}
              >
                {s.label}
              </button>
            )
          })}
        </div>

        {/* Mitarbeiter verwalten link */}
        <button
          onClick={() => navigate('/mitarbeiter')}
          style={{ marginLeft: 'auto', ...btnGhostStyle, fontSize: 12 }}
          onMouseEnter={btnGhostHover}
          onMouseLeave={btnGhostLeave}
        >
          <CalendarDays size={13} /> Mitarbeiter verwalten
        </button>
      </div>

      {/* Calendar area */}
      <div style={{ ...card({ padding: 0 }), overflow: 'hidden', position: 'relative' }}>
        {loading && (
          <div style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(22,38,56,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 24, height: 24, border: `3px solid ${C.green}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        )}

        {view === 'woche' && (
          <WeekView
            weekDays={getWeekDays()}
            employees={employees}
            zuweisungen={zuweisungen}
            abwesenheiten={abwesenheiten}
            onRefresh={load}
          />
        )}

        {view === 'monat' && (
          <MonthView
            currentDate={currentDate}
            employees={employees}
            zuweisungen={zuweisungen}
            abwesenheiten={abwesenheiten}
            onRefresh={load}
          />
        )}

        {view === 'tag' && (
          <div style={{ padding: 20 }}>
            <DayView
              currentDate={currentDate}
              employees={employees}
              zuweisungen={zuweisungen}
              abwesenheiten={abwesenheiten}
            />
          </div>
        )}
      </div>

      {/* Drawers */}
      {showZuweisungDrawer && (
        <ZuweisungDrawer
          onSaved={() => { setShowZuweisungDrawer(false); load() }}
          onClose={() => setShowZuweisungDrawer(false)}
        />
      )}

      {showAbwesenheitDrawer && (
        <AbwesenheitDrawer
          onSaved={() => { setShowAbwesenheitDrawer(false); load() }}
          onClose={() => setShowAbwesenheitDrawer(false)}
        />
      )}

      {/* Close dropdowns on outside click */}
      {showEmpFilter && (
        <div onClick={() => setShowEmpFilter(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
      )}
    </div>
  )
}
