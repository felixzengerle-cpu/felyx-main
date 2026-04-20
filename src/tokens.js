// Shared design tokens — used by both legacy .jsx and new .tsx files

export const C = {
  bg:      '#0F1B2D',
  surface: '#162638',
  surface2:'#1C3048',
  border:  'rgba(255,255,255,0.07)',
  text:    '#F2F5F9',
  muted:   '#7A9BB5',
  blue:    '#11B981',
  green:   '#11B981',
  orange:  '#F59E0B',
  red:     '#EF4444',
  grey:    '#64748B',
}

export const R = 8

export const btn = () => ({
  display:'inline-flex', alignItems:'center', gap:8,
  padding:'10px 20px', borderRadius:R, border:'none',
  background: C.green,
  color:'#fff', fontSize:14, fontWeight:600, cursor:'pointer',
  fontFamily:"'DM Sans',sans-serif",
  transition:'transform 0.15s, box-shadow 0.15s',
  boxShadow: '0 4px 16px rgba(17,185,129,0.3)',
})

export const btnHover = (e) => {
  e.currentTarget.style.transform = 'translateY(-2px)'
  e.currentTarget.style.boxShadow = '0 8px 24px rgba(17,185,129,0.45)'
}

export const btnLeave = (e) => {
  e.currentTarget.style.transform = 'translateY(0)'
  e.currentTarget.style.boxShadow = '0 4px 16px rgba(17,185,129,0.3)'
}

export const btnGhostStyle = {
  display:'inline-flex', alignItems:'center', gap:6,
  padding:'8px 16px', borderRadius:R,
  border:`1px solid ${C.border}`, background:'transparent',
  color:C.muted, fontSize:13, fontWeight:500, cursor:'pointer',
  fontFamily:"'DM Sans',sans-serif", transition:'color 0.15s, border-color 0.15s, background 0.15s',
}

export const btnGhostHover = (e) => {
  e.currentTarget.style.color = C.text
  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
  e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
}

export const btnGhostLeave = (e) => {
  e.currentTarget.style.color = C.muted
  e.currentTarget.style.borderColor = C.border
  e.currentTarget.style.background = 'transparent'
}

// Currency formatter — always de-DE locale per spec
export const fmtEUR = (n) =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0)

// Legacy formatter used in existing invoice dashboard (en-US — do not change, would break existing UI)
export const fmt = (n) => Number(n || 0).toLocaleString('en-US', { style:'currency', currency:'EUR' })

// Absolute date — de-DE medium format
export const fmtDate = (d) =>
  d ? new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' }).format(new Date(d)) : '—'

// Legacy date formatter used in existing Dashboard (do not change)
export const fmtDateLegacy = (d) => d ? new Date(d).toLocaleDateString('en-US') : '—'

// Card container style
export const card = (extra = {}) => ({
  background: C.surface,
  borderRadius: R,
  border: `1px solid ${C.border}`,
  padding: 20,
  ...extra,
})

// Input field style
export const inputStyle = {
  width: '100%',
  background: C.surface2,
  border: `1px solid ${C.border}`,
  borderRadius: R,
  color: C.text,
  fontSize: 14,
  padding: '9px 12px',
  fontFamily: "'DM Sans',sans-serif",
  outline: 'none',
  boxSizing: 'border-box',
}

// Label style
export const labelStyle = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: C.muted,
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
}
