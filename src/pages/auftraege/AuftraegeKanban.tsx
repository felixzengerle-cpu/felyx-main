import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DndContext, DragEndEvent, DragStartEvent, DragOverlay,
  closestCorners, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import { useDroppable, useDraggable } from '@dnd-kit/core'
import { Plus, Loader2, List, LayoutDashboard as KanbanIcon } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { de } from 'date-fns/locale'
import {
  C, R, btn, btnHover, btnLeave, btnGhostStyle, btnGhostHover, btnGhostLeave, fmtEUR,
} from '../../tokens'
import { listAuftraege, updateAuftragStatus, groupByStatus } from '../../lib/auftraege'
import { AuftragStatusBadge, AUFTRAG_STATUS_ORDER, ALLOWED_TRANSITIONS } from '../../components/AuftragStatusBadge'
import { AuftragForm } from './AuftragForm'
import { useToast } from '../../components/Toast'
import { useViewPreference } from '../../lib/useViewPreference'
import type { AuftragStatus } from '../../types/db'
import type { AuftragMitKunde } from '../../lib/auftraege'
import AuftraegeList from './AuftraegeList'

const STATUS_LABELS: Record<AuftragStatus, string> = {
  anfrage: 'Anfrage', angebot: 'Angebot', angenommen: 'Angenommen', geplant: 'Geplant',
  in_bearbeitung: 'In Bearbeitung', abgeschlossen: 'Abgeschlossen', berechnet: 'Berechnet',
  bezahlt: 'Bezahlt', storniert: 'Storniert',
}

// ── Drag card overlay ──────────────────────────────────────────────────────────
function DragCard({ auftrag }: { auftrag: AuftragMitKunde }) {
  return (
    <div style={{
      background: C.surface2, borderRadius: R, border: `1px solid ${C.green}`,
      padding: '12px 14px', width: 272, opacity: 0.9, boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    }}>
      <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>{auftrag.auftrag_nr}</div>
      <div style={{ fontWeight: 600, color: C.text, fontSize: 13, marginBottom: 4 }}>{auftrag.titel}</div>
      <div style={{ fontSize: 12, color: C.muted }}>{auftrag.kunden?.firmenname}</div>
    </div>
  )
}

// ── Kanban Card ────────────────────────────────────────────────────────────────
function KanbanCard({
  auftrag, onClick, isDragging,
}: {
  auftrag: AuftragMitKunde
  onClick: () => void
  isDragging?: boolean
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: auftrag.id })
  const style: React.CSSProperties = {
    background: C.surface2, borderRadius: R, border: `1px solid ${C.border}`,
    padding: '12px 14px', marginBottom: 8, cursor: 'grab',
    opacity: isDragging ? 0.4 : 1,
    transform: transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : undefined,
    transition: isDragging ? 'none' : 'background 0.15s',
  }
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <div style={{ fontSize: 10, color: C.muted, marginBottom: 4, fontFamily: "'JetBrains Mono',monospace" }}>
        {auftrag.auftrag_nr}
      </div>
      <div
        style={{ fontWeight: 600, color: C.text, fontSize: 13, lineHeight: 1.4, marginBottom: 6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
        onClick={onClick}
      >
        {auftrag.titel}
      </div>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>{auftrag.kunden?.firmenname ?? '—'}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
            background: auftrag.preistyp === 'festpreis' ? C.green : 'transparent',
            border: `1.5px solid ${C.green}`,
          }} title={auftrag.preistyp ?? ''} />
          <span style={{ fontSize: 12, fontWeight: 600, color: auftrag.vereinbarter_preis != null ? C.text : C.grey }}>
            {auftrag.vereinbarter_preis != null ? fmtEUR(auftrag.vereinbarter_preis) : '—'}
          </span>
        </div>
        <span style={{ fontSize: 11, color: C.muted }}>
          {formatDistanceToNow(new Date(auftrag.updated_at), { locale: de, addSuffix: true })}
        </span>
      </div>
    </div>
  )
}

// ── Kanban Column ──────────────────────────────────────────────────────────────
function KanbanColumn({
  status, cards, activeId, allowedForDrop, onCardClick,
}: {
  status: AuftragStatus
  cards: AuftragMitKunde[]
  activeId: string | null
  allowedForDrop: boolean
  onCardClick: (id: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const total = cards.reduce((s, a) => s + (a.vereinbarter_preis ?? 0), 0)
  const isDimmed = activeId && !allowedForDrop

  return (
    <div style={{
      width: 288, flexShrink: 0,
      opacity: isDimmed ? 0.35 : 1, transition: 'opacity 0.15s',
    }}>
      {/* Column header */}
      <div style={{
        padding: '10px 12px', marginBottom: 8, borderRadius: R,
        background: isOver ? 'rgba(17,185,129,0.1)' : C.surface,
        border: `1px solid ${isOver ? C.green : C.border}`, transition: 'all 0.15s',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontWeight: 600, fontSize: 13, color: C.text }}>
            {STATUS_LABELS[status]}
          </span>
          <span style={{
            fontSize: 11, fontWeight: 700, color: C.muted,
            background: C.surface2, padding: '1px 7px', borderRadius: 10,
          }}>
            {cards.length}
          </span>
        </div>
        {total > 0 && (
          <div style={{ fontSize: 11, color: C.muted }}>{fmtEUR(total)}</div>
        )}
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        style={{
          minHeight: 60, padding: isOver ? '4px' : 0,
          borderRadius: R, transition: 'padding 0.1s',
          background: isOver ? 'rgba(17,185,129,0.04)' : 'transparent',
          border: isOver ? `1px dashed ${C.green}` : '1px solid transparent',
        }}
      >
        {cards.map(a => (
          <KanbanCard
            key={a.id}
            auftrag={a}
            onClick={() => onCardClick(a.id)}
            isDragging={activeId === a.id}
          />
        ))}
      </div>
    </div>
  )
}

// ── Kanban Board ───────────────────────────────────────────────────────────────
export default function AuftraegeKanban() {
  const navigate = useNavigate()
  const toast = useToast()
  const [auftraege, setAuftraege] = useState<AuftragMitKunde[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [view, setView] = useViewPreference<'kanban' | 'liste'>('grundstein.auftraege.view', 'kanban')
  const [showStorniert, setShowStorniert] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [kundeFilter, setKundeFilter] = useState('')
  const [preistypFilter, setPreistypFilter] = useState('')

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const load = useCallback(async () => {
    setLoading(true)
    try { setAuftraege(await listAuftraege()) } catch (err: unknown) { toast.error((err as Error).message) }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = auftraege.filter(a => {
    if (!showStorniert && a.status === 'storniert') return false
    if (kundeFilter && !a.kunden?.firmenname.toLowerCase().includes(kundeFilter.toLowerCase())) return false
    if (preistypFilter && a.preistyp !== preistypFilter) return false
    return true
  })

  const grouped = groupByStatus(filtered)
  const activeAuftrag = activeId ? auftraege.find(a => a.id === activeId) : null

  const visibleStatuses = (AUFTRAG_STATUS_ORDER.filter(s => s !== 'storniert') as AuftragStatus[]).concat(showStorniert ? ['storniert' as AuftragStatus] : [])

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id))
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const auftrag = auftraege.find(a => a.id === active.id)
    const newStatus = over.id as AuftragStatus
    if (!auftrag) return

    // Check client-side transition validity
    const allowed = ALLOWED_TRANSITIONS[auftrag.status]
    if (!allowed.includes(newStatus)) {
      toast.error(`Statuswechsel von "${STATUS_LABELS[auftrag.status]}" zu "${STATUS_LABELS[newStatus]}" ist nicht erlaubt.`)
      return
    }

    // Optimistic update
    setAuftraege(prev => prev.map(a => a.id === auftrag.id ? { ...a, status: newStatus } : a))

    try {
      await updateAuftragStatus(auftrag.id, newStatus)
    } catch (err: unknown) {
      toast.error((err as Error).message)
      // Roll back
      setAuftraege(prev => prev.map(a => a.id === auftrag.id ? { ...a, status: auftrag.status } : a))
    }
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: C.text, margin: 0 }}>Aufträge</h1>
          <p style={{ color: C.muted, fontSize: 13, margin: '4px 0 0' }}>{auftraege.length} Aufträge insgesamt</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* View toggle */}
          <div style={{ display: 'flex', background: C.surface2, borderRadius: R, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
            {([['kanban', KanbanIcon], ['liste', List]] as const).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                style={{
                  background: view === v ? C.surface : 'transparent',
                  border: 'none', padding: '7px 12px', cursor: 'pointer',
                  color: view === v ? C.text : C.muted, display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: 12, fontWeight: 600, fontFamily: "'DM Sans',sans-serif",
                }}
              >
                <Icon size={14} />
              </button>
            ))}
          </div>
          <button style={btn()} onMouseEnter={btnHover} onMouseLeave={btnLeave} onClick={() => setShowForm(true)}>
            <Plus size={15} /> Neuer Auftrag
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="Kundensuche…"
          value={kundeFilter}
          onChange={e => setKundeFilter(e.target.value)}
          style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: C.text, fontSize: 13, padding: '7px 12px', fontFamily: "'DM Sans',sans-serif", outline: 'none', width: 180 }}
        />
        <select
          value={preistypFilter}
          onChange={e => setPreistypFilter(e.target.value)}
          style={{ background: C.surface2, border: `1px solid ${C.border}`, borderRadius: R, color: preistypFilter ? C.text : C.muted, fontSize: 13, padding: '7px 12px', fontFamily: "'DM Sans',sans-serif", outline: 'none' }}
        >
          <option value="">Alle Preistypen</option>
          <option value="festpreis">Festpreis</option>
          <option value="stundenlohn">Stundenlohn</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: C.muted, cursor: 'pointer', marginLeft: 'auto' }}>
          <input type="checkbox" checked={showStorniert} onChange={e => setShowStorniert(e.target.checked)} />
          Stornierte anzeigen
        </label>
      </div>

      {view === 'liste' ? (
        <AuftraegeList auftraege={filtered} onReload={load} />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 16, alignItems: 'flex-start' }}>
            {visibleStatuses.map(status => {
              const cards = (grouped[status] ?? []).sort((a, b) =>
                new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
              )
              const activeSrc = activeId ? auftraege.find(a => a.id === activeId)?.status : null
              const allowedForDrop = activeSrc ? ALLOWED_TRANSITIONS[activeSrc].includes(status) : true

              return (
                <KanbanColumn
                  key={status}
                  status={status}
                  cards={cards}
                  activeId={activeId}
                  allowedForDrop={allowedForDrop}
                  onCardClick={id => navigate(`/auftraege/${id}`)}
                />
              )
            })}
          </div>

          <DragOverlay>
            {activeAuftrag && <DragCard auftrag={activeAuftrag} />}
          </DragOverlay>
        </DndContext>
      )}

      {filtered.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted }}>
          <p style={{ marginBottom: 16 }}>
            {kundeFilter || preistypFilter ? 'Keine Aufträge entsprechen dem Filter.' : 'Noch keine Aufträge. Erstellen Sie Ihren ersten Auftrag.'}
          </p>
          {!kundeFilter && !preistypFilter && (
            <button style={btn()} onMouseEnter={btnHover} onMouseLeave={btnLeave} onClick={() => setShowForm(true)}>
              <Plus size={14} /> Ersten Auftrag anlegen
            </button>
          )}
        </div>
      )}

      {showForm && (
        <AuftragForm
          onSaved={a => { load(); setShowForm(false); navigate(`/auftraege/${a.id}`) }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}
