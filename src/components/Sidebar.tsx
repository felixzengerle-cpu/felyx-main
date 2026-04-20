import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Briefcase, Users, FileText,
  Receipt, Folder, CalendarDays, Clock, Settings,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import { C, R } from '../tokens'

const STORAGE_KEY = 'sidebar_collapsed'

interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>
  disabled?: boolean
  tooltip?: string
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Aufträge',      path: '/auftraege',   icon: Briefcase },
  { label: 'Kunden',        path: '/kunden',      icon: Users },
  { label: 'Angebote',      path: '/angebote',    icon: FileText },
  { label: 'Rechnungen',    path: '/rechnungen',  icon: Receipt },
  { label: 'Dokumente',     path: '/dokumente',   icon: Folder },
  { label: 'Team & Planung', path: '/planung',    icon: CalendarDays },
]

const COMING_SOON: NavItem[] = [
  { label: 'Dashboard',     path: '#', icon: LayoutDashboard, disabled: true, tooltip: 'Bald verfügbar — kommt mit weiteren Modulen' },
  { label: 'Zeiterfassung', path: '#', icon: Clock,           disabled: true, tooltip: 'Modul 4 — kommt bald' },
]

interface SidebarProps {
  mobileOpen: boolean
  onMobileClose: () => void
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem(STORAGE_KEY) === 'true' } catch { return false }
  })
  const location = useLocation()

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, String(collapsed)) } catch {}
  }, [collapsed])

  const w = collapsed ? 60 : 240

  function NavItemEl({ item }: { item: NavItem }) {
    const active = !item.disabled && (
      item.path === '/dashboard'
        ? location.pathname === '/dashboard'
        : location.pathname.startsWith(item.path)
    )
    if (item.disabled) {
      return (
        <div title={item.tooltip} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: collapsed ? '10px 18px' : '9px 14px',
          borderRadius: R, color: C.grey, cursor: 'not-allowed',
          fontSize: 13, fontWeight: 500, opacity: 0.45,
        }}>
          <item.icon size={16} style={{ flexShrink: 0 }} />
          {!collapsed && <span>{item.label}</span>}
        </div>
      )
    }
    return (
      <NavLink
        to={item.path}
        onClick={() => { if (window.innerWidth < 768) onMobileClose() }}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: collapsed ? '10px 18px' : '9px 14px',
          borderRadius: R, textDecoration: 'none',
          fontSize: 13, fontWeight: 500,
          color: active ? C.text : C.muted,
          background: active ? 'rgba(17,185,129,0.1)' : 'transparent',
          transition: 'background 0.15s, color 0.15s',
          borderLeft: active ? `2px solid ${C.green}` : '2px solid transparent',
        }}
        onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
        onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = active ? 'rgba(17,185,129,0.1)' : 'transparent' }}
        title={collapsed ? item.label : undefined}
      >
        <item.icon size={16} style={{ flexShrink: 0, color: active ? C.green : C.muted }} />
        {!collapsed && <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
      </NavLink>
    )
  }

  const inner = (
    <div style={{
      display: 'flex', flexDirection: 'column',
      width: w, height: '100%',
      background: C.surface, borderRight: `1px solid ${C.border}`,
      transition: 'width 0.2s', overflow: 'hidden',
    }}>
      {/* Logo + collapse toggle */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between',
        padding: '0 12px', borderBottom: `1px solid ${C.border}`, height: 60, flexShrink: 0,
      }}>
        {!collapsed && (
          <span style={{ fontWeight: 700, fontSize: 15, color: C.text, letterSpacing: '-0.01em' }}>
            Grundstein <span style={{ color: C.green }}>AI</span>
          </span>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          style={{
            background: 'transparent', border: `1px solid ${C.border}`,
            borderRadius: R, color: C.muted, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 28, height: 28, flexShrink: 0,
          }}
          title={collapsed ? 'Ausklappen' : 'Einklappen'}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 8px', overflowY: 'auto', overflowX: 'hidden' }}>
        {NAV_ITEMS.map(item => <NavItemEl key={item.path} item={item} />)}

        <div style={{ margin: '12px 6px', borderTop: `1px solid ${C.border}` }} />
        {!collapsed && (
          <div style={{
            fontSize: 10, fontWeight: 700, color: C.grey,
            textTransform: 'uppercase', letterSpacing: '0.08em',
            padding: '4px 14px 6px',
          }}>
            Bald verfügbar
          </div>
        )}
        {COMING_SOON.map(item => <NavItemEl key={item.label} item={item} />)}
      </nav>

      {/* Settings */}
      <div style={{ padding: '8px', borderTop: `1px solid ${C.border}` }}>
        <NavItemEl item={{ label: 'Einstellungen', path: '/einstellungen', icon: Settings }} />
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop: sticky sidebar */}
      <div style={{ display: 'flex', flexShrink: 0, height: '100vh', position: 'sticky', top: 0 }}>
        {inner}
      </div>

      {/* Mobile: slide-over drawer */}
      {mobileOpen && (
        <div
          onClick={onMobileClose}
          style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex' }}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} />
          <div
            style={{ position: 'relative', zIndex: 1, height: '100vh' }}
            onClick={e => e.stopPropagation()}
          >
            {inner}
          </div>
        </div>
      )}
    </>
  )
}

export default Sidebar
