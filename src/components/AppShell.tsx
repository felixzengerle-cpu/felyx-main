import { useState, lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Menu, LogOut, Loader2 } from 'lucide-react'
import { BetriebProvider, useBetrieb } from '../context/BetriebContext'
import Sidebar from './Sidebar'
import { ToastProvider } from './Toast'
import { C, R, btnGhostStyle, btnGhostHover, btnGhostLeave } from '../tokens'
import { supabase } from '../supabase'

// Lazy-load page components so the bundle stays lean
const Dashboard         = lazy(() => import('../pages/Dashboard'))
const KundenList        = lazy(() => import('../pages/kunden/KundenList'))
const KundeDetail       = lazy(() => import('../pages/kunden/KundeDetail'))
const AuftraegeKanban   = lazy(() => import('../pages/auftraege/AuftraegeKanban'))
const AuftragDetail     = lazy(() => import('../pages/auftraege/AuftragDetail'))
const AngeboteList      = lazy(() => import('../pages/angebote/AngeboteList'))
const AngebotBuilder    = lazy(() => import('../pages/angebote/AngebotBuilder'))
const DokumenteBrowser  = lazy(() => import('../pages/dokumente/DokumenteBrowser'))
const Einstellungen     = lazy(() => import('../pages/Einstellungen'))
const FirmaSettings     = lazy(() => import('../pages/einstellungen/FirmaSettings'))
const RechnungDetail    = lazy(() => import('../pages/rechnungen/RechnungDetail'))
const MitarbeiterList   = lazy(() => import('../pages/mitarbeiter/MitarbeiterList'))
const MitarbeiterDetail = lazy(() => import('../pages/mitarbeiter/MitarbeiterDetail'))
const PlanungPage       = lazy(() => import('../pages/planung/PlanungPage'))

function PageSpinner() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <Loader2 size={28} style={{ color: C.green, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { betrieb } = useBetrieb()

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  return (
    <header style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px', height: 60, background: C.bg,
      borderBottom: `1px solid ${C.border}`, flexShrink: 0, position: 'sticky', top: 0, zIndex: 10,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Mobile menu button */}
        <button
          onClick={onMenuClick}
          style={{ ...btnGhostStyle, padding: '6px 8px' }}
          onMouseEnter={btnGhostHover}
          onMouseLeave={btnGhostLeave}
          className="mobile-menu-btn"
        >
          <Menu size={16} />
        </button>
        <span style={{ fontWeight: 600, fontSize: 14, color: C.text }}>
          {betrieb?.firmenname ?? ''}
        </span>
      </div>
      <button
        onClick={handleLogout}
        style={btnGhostStyle}
        onMouseEnter={btnGhostHover}
        onMouseLeave={btnGhostLeave}
      >
        <LogOut size={13} />
        <span>Abmelden</span>
      </button>
    </header>
  )
}

function ShellInner() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: C.bg, fontFamily: "'DM Sans',sans-serif" }}>
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar onMenuClick={() => setMobileOpen(o => !o)} />
        <main style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>
          <Suspense fallback={<PageSpinner />}>
            <Routes>
              <Route index element={<Navigate to="/auftraege" replace />} />
              <Route path="/dashboard"  element={<Navigate to="/rechnungen" replace />} />
              <Route path="/auftraege"  element={<AuftraegeKanban />} />
              <Route path="/auftraege/:id" element={<AuftragDetail />} />
              <Route path="/auftraege/:auftragId/angebote/:angebotId" element={<AngebotBuilder />} />
              <Route path="/kunden"     element={<KundenList />} />
              <Route path="/kunden/:id" element={<KundeDetail />} />
              <Route path="/angebote"   element={<AngeboteList />} />
              <Route path="/dokumente"  element={<DokumenteBrowser />} />
              <Route path="/einstellungen" element={<Einstellungen />} />
              <Route path="/einstellungen/firma" element={<FirmaSettings />} />
              <Route path="/rechnungen" element={<Dashboard />} />
              <Route path="/rechnungen/:id" element={<RechnungDetail />} />
              <Route path="/planung"    element={<PlanungPage />} />
              <Route path="/mitarbeiter" element={<MitarbeiterList />} />
              <Route path="/mitarbeiter/:id" element={<MitarbeiterDetail />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      <style>{`
        @media (min-width: 768px) { .mobile-menu-btn { display: none !important; } }
        @media (max-width: 767px) { .sidebar-always { display: none !important; } }
      `}</style>
    </div>
  )
}

interface AppShellProps {
  user: { id: string; email?: string }
  onLogout: () => void
  onReset: () => void
}

export default function AppShell({ user }: AppShellProps) {
  return (
    <ToastProvider>
      <BetriebProvider userId={user.id}>
        <ShellInner />
      </BetriebProvider>
    </ToastProvider>
  )
}
