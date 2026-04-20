import { useNavigate } from 'react-router-dom'
import { MapPin, Phone, GraduationCap, Heart, BookOpen, Calendar } from 'lucide-react'
import { C, R, card } from '../../tokens'
import { RolleBadge } from '../mitarbeiter/MitarbeiterList'
import type { Mitarbeiter, Abwesenheit } from '../../types/db'
import type { ZuweisungMitDetails } from '../../lib/planung'

const ABWESENHEIT_TYP_CONFIG: Record<string, { label: string; icon: typeof GraduationCap; color: string }> = {
  urlaub:      { label: 'Urlaub',       icon: Calendar,     color: '#818cf8' },
  krank:       { label: 'Krank',        icon: Heart,        color: C.red },
  fortbildung: { label: 'Fortbildung',  icon: GraduationCap,color: '#f59e0b' },
  sonstiges:   { label: 'Abwesend',     icon: Calendar,     color: C.muted },
}

interface Props {
  currentDate: Date
  employees: Mitarbeiter[]
  zuweisungen: ZuweisungMitDetails[]
  abwesenheiten: Abwesenheit[]
}

export function DayView({ currentDate, employees, zuweisungen, abwesenheiten }: Props) {
  const navigate = useNavigate()
  const dateStr = currentDate.toISOString().slice(0, 10)

  function empZuwForDay(empId: string): ZuweisungMitDetails[] {
    return zuweisungen.filter(z =>
      z.mitarbeiter_id === empId &&
      z.status !== 'storniert' &&
      z.start_date <= dateStr &&
      z.end_date >= dateStr
    )
  }

  function empAbsForDay(empId: string): Abwesenheit[] {
    return abwesenheiten.filter(a =>
      a.mitarbeiter_id === empId &&
      a.start_date <= dateStr &&
      a.end_date >= dateStr
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {employees.map(emp => {
        const dayZuw = empZuwForDay(emp.id)
        const dayAbs = empAbsForDay(emp.id)
        const hasAbsence = dayAbs.length > 0
        const hasAssignment = dayZuw.length > 0

        return (
          <div key={emp.id} style={{ ...card(), padding: 0, overflow: 'hidden' }}>
            {/* Employee header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: `1px solid ${C.border}`, background: hasAbsence ? 'rgba(100,116,139,0.08)' : 'transparent' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: emp.farbe, flexShrink: 0, border: `2px solid ${C.border}` }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{emp.vorname} {emp.nachname}</div>
              </div>
              <div style={{ marginLeft: 8 }}>
                <RolleBadge rolle={emp.rolle} />
              </div>
            </div>

            {/* Content */}
            <div>
              {hasAbsence && dayAbs.map(a => {
                const cfg = ABWESENHEIT_TYP_CONFIG[a.typ] ?? ABWESENHEIT_TYP_CONFIG.sonstiges
                const Icon = cfg.icon
                return (
                  <div key={a.id} style={{
                    padding: '14px 16px',
                    background: 'rgba(100,116,139,0.06)',
                    display: 'flex', alignItems: 'flex-start', gap: 12,
                  }}>
                    <div style={{ width: 32, height: 32, borderRadius: R, background: `${cfg.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={16} style={{ color: cfg.color }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: cfg.color }}>{cfg.label}</div>
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                        {a.status === 'genehmigt' ? 'Genehmigt' : a.status === 'beantragt' ? 'Beantragt' : 'Abgelehnt'}
                      </div>
                      {a.notizen && <div style={{ fontSize: 12, color: C.muted, marginTop: 4, fontStyle: 'italic' }}>{a.notizen}</div>}
                    </div>
                  </div>
                )
              })}

              {hasAssignment && dayZuw.map(z => (
                <div
                  key={z.id}
                  onClick={() => z.auftraege && navigate(`/auftraege/${z.auftraege.id}`)}
                  style={{
                    padding: '14px 16px', cursor: 'pointer',
                    display: 'flex', alignItems: 'flex-start', gap: 12,
                    borderTop: hasAbsence ? `1px solid ${C.border}` : 'none',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ width: 32, height: 32, borderRadius: R, background: (emp.farbe) + '33', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <MapPin size={15} style={{ color: emp.farbe }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: C.text }}>
                      {z.auftraege?.titel}
                    </div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                      {z.auftraege?.auftrag_nr}
                      {z.auftraege?.kunden && ` • ${z.auftraege.kunden.firmenname}`}
                    </div>
                    {(z.auftraege?.einsatzadresse || z.auftraege?.kunden?.einsatzadresse_default) && (
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                        {z.auftraege.einsatzadresse || z.auftraege.kunden?.einsatzadresse_default}
                      </div>
                    )}
                    {z.notizen && (
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 4, fontStyle: 'italic' }}>{z.notizen}</div>
                    )}
                  </div>
                </div>
              ))}

              {!hasAssignment && !hasAbsence && (
                <div style={{ padding: '12px 16px', fontSize: 13, color: C.muted }}>
                  — (keine Zuweisung)
                </div>
              )}
            </div>
          </div>
        )
      })}

      {employees.length === 0 && (
        <div style={{ textAlign: 'center', color: C.muted, padding: 48 }}>Keine Mitarbeiter gefunden.</div>
      )}
    </div>
  )
}
