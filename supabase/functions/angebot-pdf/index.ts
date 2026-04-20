import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

// Platzhalter — echte PDF-Generierung läuft über den client-side @react-pdf/renderer
// in src/lib/angebotPdf.ts. Diese Edge Function bleibt reserviert für zukünftige
// Automatisierung via n8n (z.B. automatischer PDF-Versand bei Statusänderung).
serve(async (_req) => {
  return new Response(
    JSON.stringify({ message: 'PDF generation runs client-side. This function is reserved for future automation.' }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  )
})
