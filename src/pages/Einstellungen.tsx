import { Navigate } from 'react-router-dom'

// Main /einstellungen path redirects straight to /einstellungen/firma
export default function Einstellungen() {
  return <Navigate to="/einstellungen/firma" replace />
}
