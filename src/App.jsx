import { useState, useEffect, useRef, useCallback } from 'react'
import LandingPage from './LandingPage'
import { supabase } from './supabase'
import {
  Check, Clock, AlertTriangle, Upload, RefreshCw,
  Building2, FileText, Euro, Loader2, ChevronDown,
  ArrowRight, ChevronRight, ChevronLeft,
  MessageSquare, Database, BarChart3,
  LogOut, LogIn, Mail, Lock, X, Bot, FileDown, Rocket, User,
} from 'lucide-react'
import '@n8n/chat/style.css'
import { createChat } from '@n8n/chat'
import AppShell from './components/AppShell'

const N8N_CHAT_URL     = 'https://jasper-graefe.app.n8n.cloud/webhook/b464d3bd-3058-426b-be50-9221f9c18a8e/chat'
const N8N_REMINDER_URL = 'https://jasper-graefe.app.n8n.cloud/webhook/invoice-reminder'
const fmt     = (n) => Number(n || 0).toLocaleString('en-US', { style:'currency', currency:'EUR' })
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US') : '—'
const getUserName = (u) => u?.user_metadata?.full_name || u?.email?.split('@')[0] || 'there'

// ── Design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:      '#0F1B2D',
  surface: '#162638',
  surface2:'#1C3048',
  border:  'rgba(255,255,255,0.07)',
  text:    '#F2F5F9',
  muted:   '#7A9BB5',
  blue:    '#11B981',   // accent = green throughout
  green:   '#11B981',
  orange:  '#F59E0B',
  red:     '#EF4444',
  grey:    '#64748B',
}
const R = 8

const btn = (accent = 'green') => ({
  display:'inline-flex', alignItems:'center', gap:8,
  padding:'10px 20px', borderRadius:R, border:'none',
  background: C.green,
  color:'#fff', fontSize:14, fontWeight:600, cursor:'pointer',
  fontFamily:"'DM Sans',sans-serif",
  transition:'transform 0.15s, box-shadow 0.15s',
  boxShadow: '0 4px 16px rgba(17,185,129,0.3)',
})
const btnHover = (e) => {
  e.currentTarget.style.transform = 'translateY(-2px)'
  e.currentTarget.style.boxShadow = '0 8px 24px rgba(17,185,129,0.45)'
}
const btnLeave = (e) => {
  e.currentTarget.style.transform = 'translateY(0)'
  e.currentTarget.style.boxShadow = '0 4px 16px rgba(17,185,129,0.3)'
}
const btnGhostStyle = {
  display:'inline-flex', alignItems:'center', gap:6,
  padding:'8px 16px', borderRadius:R,
  border:`1px solid ${C.border}`, background:'transparent',
  color:C.muted, fontSize:13, fontWeight:500, cursor:'pointer',
  fontFamily:"'DM Sans',sans-serif", transition:'color 0.15s, border-color 0.15s, background 0.15s',
}
const btnGhostHover = (e) => {
  e.currentTarget.style.color = C.text
  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
  e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
}
const btnGhostLeave = (e) => {
  e.currentTarget.style.color = C.muted
  e.currentTarget.style.borderColor = C.border
  e.currentTarget.style.background = 'transparent'
}

// ── Status ───────────────────────────────────────────────────────────────────
const statusMap = {
  bezahlt:     { label:'Paid',      color:C.green,  bg:'rgba(17,185,129,0.12)',  icon:Check },
  paid:        { label:'Paid',      color:C.green,  bg:'rgba(17,185,129,0.12)',  icon:Check },
  offen:       { label:'Open',      color:C.orange, bg:'rgba(245,158,11,0.12)',  icon:Clock },
  open:        { label:'Open',      color:C.orange, bg:'rgba(245,158,11,0.12)',  icon:Clock },
  ueberfaellig:{ label:'Overdue',   color:C.red,    bg:'rgba(239,68,68,0.12)',   icon:AlertTriangle },
  overdue:     { label:'Overdue',   color:C.red,    bg:'rgba(239,68,68,0.12)',   icon:AlertTriangle },
  storniert:   { label:'Cancelled', color:C.grey,   bg:'rgba(100,116,139,0.12)', icon:Clock },
  cancelled:   { label:'Cancelled', color:C.grey,   bg:'rgba(100,116,139,0.12)', icon:Clock },
}
function StatusBadge({ status }) {
  const s = statusMap[status] || statusMap.open; const Icon = s.icon
  return <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'3px 10px',borderRadius:20,fontSize:12,fontWeight:600,color:s.color,background:s.bg}}><Icon size={11}/>{s.label}</span>
}

// ── Logo ─────────────────────────────────────────────────────────────────────
function GrundsteinLogo({ size = 36 }) {
  const h = Math.round(size * 0.83)
  return (
    <svg width={size} height={h} viewBox="0 0 36 30" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="0"  y="0"  width="4"  height="26" fill={C.text}  rx="1"/>
      <rect x="0"  y="22" width="18" height="4"  fill={C.text}  rx="1"/>
      <rect x="10" y="0"  width="20" height="20" fill={C.green} rx="2"/>
      <rect x="15" y="5"  width="10" height="10" fill={C.bg}    rx="1"/>
    </svg>
  )
}
function LogoMark({ size = 36 }) {
  return (
    <div style={{display:'flex',alignItems:'center',gap:10}}>
      <GrundsteinLogo size={size}/>
      <span style={{fontSize:size*0.58,fontWeight:700,color:C.text,letterSpacing:'-0.01em',lineHeight:1}}>
        Grundstein <span style={{color:C.green}}>AI</span>
      </span>
    </div>
  )
}

// ── Auth Screen ───────────────────────────────────────────────────────────────
function AuthScreen({ onAuth, onBack, defaultTab = 'login' }) {
  const [tab, setTab] = useState(defaultTab)           // 'login' | 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const isLogin = tab === 'login'
  const accent = C.green

  function switchTab(t) { setTab(t); setName(''); setEmail(''); setPassword(''); setError(null) }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError(null)
    if (isLogin) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message); else onAuth(data.user, false)
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: name } },
      })
      if (error) setError(error.message); else if (data.user) onAuth(data.user, true)
    }
    setLoading(false)
  }

  return (
    <div style={{minHeight:'100vh',background:C.bg,display:'flex',flexDirection:'column',fontFamily:"'DM Sans',sans-serif"}}>
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 40px'}}>
        <LogoMark size={30}/>
        {onBack && (
          <button onClick={onBack} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
            ← Back
          </button>
        )}
      </header>
      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center'}}>
        <div style={{width:'100%',maxWidth:440,padding:'0 24px'}}>
          {/* Tab switcher */}
          <div style={{display:'flex',borderBottom:`2px solid ${C.border}`,marginBottom:28}}>
            {[['login','Sign in'],['signup','Create account']].map(([t, label]) => (
              <button key={t} onClick={() => switchTab(t)}
                style={{flex:1,background:'none',border:'none',padding:'12px',fontSize:15,fontWeight:600,cursor:'pointer',fontFamily:"'DM Sans',sans-serif",
                  color: tab === t ? C.green : C.muted,
                  borderBottom: tab === t ? `2px solid ${C.green}` : '2px solid transparent',
                  marginBottom:-2, transition:'color 0.15s, border-color 0.15s',
                }}>
                {label}
              </button>
            ))}
          </div>
          <div style={{textAlign:'center',marginBottom:24}}>
            <h2 style={{color:C.text,fontSize:22,fontWeight:700,marginBottom:4}}>
              {isLogin ? 'Welcome back' : 'Join Grundstein AI'}
            </h2>
            <p style={{color:C.muted,fontSize:14,margin:0}}>
              {isLogin ? 'Sign in to access your ERP' : 'Set up your personalized ERP in minutes'}
            </p>
          </div>
          <div style={{background:C.surface,borderRadius:R,padding:'28px 24px',border:`1px solid rgba(17,185,129,0.2)`}}>
            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <div style={{marginBottom:14}}>
                  <label style={{fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.07em',display:'block',marginBottom:5}}>Your name</label>
                  <div style={{position:'relative'}}>
                    <User size={14} style={{position:'absolute',left:12,top:12,color:C.muted}}/>
                    <input type="text" value={name} onChange={e=>setName(e.target.value)} required={!isLogin} placeholder="Jane Doe"
                      style={{width:'100%',padding:'10px 12px 10px 36px',borderRadius:R,border:`1.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:'none',boxSizing:'border-box',transition:'border-color 0.15s'}}
                      onFocus={e=>e.target.style.borderColor=accent} onBlur={e=>e.target.style.borderColor=C.border}/>
                  </div>
                </div>
              )}
              <div style={{marginBottom:14}}>
                <label style={{fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.07em',display:'block',marginBottom:5}}>Email</label>
                <div style={{position:'relative'}}>
                  <Mail size={14} style={{position:'absolute',left:12,top:12,color:C.muted}}/>
                  <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="name@company.com"
                    style={{width:'100%',padding:'10px 12px 10px 36px',borderRadius:R,border:`1.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:'none',boxSizing:'border-box',transition:'border-color 0.15s'}}
                    onFocus={e=>e.target.style.borderColor=accent} onBlur={e=>e.target.style.borderColor=C.border}/>
                </div>
              </div>
              <div style={{marginBottom:22}}>
                <label style={{fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.07em',display:'block',marginBottom:5}}>Password</label>
                <div style={{position:'relative'}}>
                  <Lock size={14} style={{position:'absolute',left:12,top:12,color:C.muted}}/>
                  <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder={isLogin?'••••••••':'Min. 6 characters'} minLength={6}
                    style={{width:'100%',padding:'10px 12px 10px 36px',borderRadius:R,border:`1.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:'none',boxSizing:'border-box',transition:'border-color 0.15s'}}
                    onFocus={e=>e.target.style.borderColor=accent} onBlur={e=>e.target.style.borderColor=C.border}/>
                </div>
              </div>
              {error && <div style={{background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.25)',borderRadius:R,padding:'9px 13px',marginBottom:14,color:'#f87171',fontSize:13}}>{error}</div>}
              <button type="submit" disabled={loading}
                style={{...btn(), width:'100%', justifyContent:'center', padding:'12px', fontSize:15, opacity:loading ? 0.7 : 1, cursor:loading?'not-allowed':'pointer'}}
                onMouseEnter={loading ? null : btnHover} onMouseLeave={loading ? null : btnLeave}>
                {loading && <Loader2 size={16} style={{animation:'spin 1s linear infinite'}}/>}
                {isLogin ? 'Sign in' : 'Create account'}
              </button>
            </form>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}


// ── Onboarding Intro (Lecture Series) ─────────────────────────────────────────
const INTRO_SLIDES = [
  {
    icon: MessageSquare,
    title: 'Tell us how you work',
    body: 'We\'ll ask about your trade, your team, your rates, and how you invoice. The more you share, the better your ERP fits your day-to-day. This takes about 5 minutes.',
  },
  {
    icon: Database,
    title: 'Grundstein AI builds your ERP',
    body: 'Based on your input, we instantly generate a fully customized system — invoicing, customer management, HR fields, and reporting. All tuned to your specific trade. No templates, no clutter.',
  },
  {
    icon: BarChart3,
    title: 'Your dashboard goes live',
    body: 'From day one, your BillForge dashboard gives you a real-time view of your revenue, open invoices, and overdue payments. Import existing invoices via CSV or start fresh.',
  },
  {
    icon: Rocket,
    title: 'Scale & automate as you grow',
    body: 'As Grundstein AI learns your business logic, you can add new modules and agentic workflows — supporting your international growth with a highly productive team and minimal admin overhead.',
  },
]

function OnboardingIntro({ user, onSelectChat, onSelectForm, onSkip }) {
  const [slide, setSlide] = useState(0)
  const [visible, setVisible] = useState(true)
  const name = getUserName(user)
  const total = INTRO_SLIDES.length

  function goTo(n) {
    setVisible(false)
    setTimeout(() => { setSlide(n); setVisible(true) }, 180)
  }

  // Choice screen (after all slides)
  if (slide >= total) {
    return (
      <div style={{minHeight:'100vh',background:C.bg,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',fontFamily:"'DM Sans',sans-serif",padding:40}}>
        <LogoMark size={30} style={{marginBottom:32}}/>
        <div style={{marginTop:24,textAlign:'center',marginBottom:40}}>
          <h2 style={{color:C.text,fontSize:26,fontWeight:700,marginBottom:8}}>How would you like to get started?</h2>
          <p style={{color:C.muted,fontSize:16}}>Choose the path that works best for you.</p>
        </div>
        <div style={{display:'flex',gap:20,flexWrap:'wrap',justifyContent:'center'}}>
          {[
            { icon:Bot, accent:C.green, borderCol:'rgba(17,185,129,0.25)', title:'Chat with AI', desc:'Have a natural conversation. We\'ll extract everything we need to build your ERP.', action:onSelectChat, label:'Start chatting' },
            { icon:FileDown, accent:C.green, borderCol:'rgba(17,185,129,0.25)', title:'Fill out a form', desc:'Prefer structure? Download our questionnaire, fill it in, and upload it back.', action:onSelectForm, label:'Open form' },
          ].map((card, i) => (
            <div key={i}
              style={{background:C.surface,border:`1px solid ${card.borderCol}`,borderRadius:R,padding:'28px 28px',maxWidth:280,cursor:'pointer',transition:'transform 0.15s, box-shadow 0.15s',textAlign:'center'}}
              onClick={card.action}
              onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-3px)';e.currentTarget.style.boxShadow=`0 8px 28px rgba(0,0,0,0.25)`}}
              onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='none'}}>
              <div style={{width:52,height:52,borderRadius:R,background:'rgba(17,185,129,0.12)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 16px'}}>
                <card.icon size={22} style={{color:card.accent}}/>
              </div>
              <div style={{fontWeight:700,fontSize:16,color:C.text,marginBottom:8}}>{card.title}</div>
              <div style={{fontSize:13,color:C.muted,lineHeight:1.6,marginBottom:20}}>{card.desc}</div>
              <button style={{...btn(),width:'100%',justifyContent:'center'}}
                onMouseEnter={btnHover} onMouseLeave={btnLeave}>
                {card.label} <ArrowRight size={14}/>
              </button>
            </div>
          ))}
        </div>
        <button onClick={onSkip} style={{marginTop:32,background:'none',border:'none',color:C.muted,fontSize:13,cursor:'pointer',fontFamily:"'DM Sans',sans-serif"}}
          onMouseEnter={e=>e.currentTarget.style.color=C.text} onMouseLeave={e=>e.currentTarget.style.color=C.muted}>
          Skip intro and go straight to chat →
        </button>
      </div>
    )
  }

  const s = INTRO_SLIDES[slide]
  const Icon = s.icon

  return (
    <div style={{minHeight:'100vh',background:C.bg,display:'flex',flexDirection:'column',fontFamily:"'DM Sans',sans-serif"}}>
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 40px'}}>
        <LogoMark size={30}/>
        <button onClick={onSkip}
          style={{...btnGhostStyle,display:'flex',alignItems:'center',gap:6}}
          onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
          <X size={13}/> Skip intro
        </button>
      </header>

      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'0 40px'}}>
        <div style={{maxWidth:560,width:'100%',opacity:visible?1:0,transition:'opacity 0.18s ease'}}>
          {/* Step indicator */}
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:32,justifyContent:'center'}}>
            {INTRO_SLIDES.map((_,i) => (
              <div key={i} style={{width:i===slide?24:8,height:8,borderRadius:4,background:i===slide||i<slide?C.green:C.border,transition:'all 0.25s',cursor:'pointer'}} onClick={()=>goTo(i)}/>
            ))}
          </div>

          {/* Slide label */}
          <div style={{fontSize:12,fontWeight:600,color:C.muted,letterSpacing:'0.08em',textTransform:'uppercase',textAlign:'center',marginBottom:12}}>
            Step {slide+1} of {total}
          </div>

          {/* Icon */}
          <div style={{width:64,height:64,borderRadius:R,background:'rgba(17,185,129,0.1)',border:`1px solid rgba(17,185,129,0.2)`,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 24px'}}>
            <Icon size={28} style={{color:C.green}}/>
          </div>

          {/* Content */}
          {slide === 0 && (
            <h2 style={{fontSize:28,fontWeight:700,textAlign:'center',marginBottom:10,color:C.text}}>
              Hi {name}, welcome to Grundstein AI 👋
            </h2>
          )}
          {slide > 0 && (
            <h2 style={{fontSize:28,fontWeight:700,textAlign:'center',marginBottom:10,color:C.text}}>{s.title}</h2>
          )}
          <p style={{fontSize:16,color:C.muted,lineHeight:1.75,textAlign:'center',marginBottom:40}}>{s.body}</p>

          {/* Navigation */}
          <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:16}}>
            {slide > 0 && (
              <button onClick={()=>goTo(slide-1)} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
                <ChevronLeft size={15}/> Back
              </button>
            )}
            <button onClick={()=>goTo(slide+1)} style={{...btn(),padding:'11px 28px'}}
              onMouseEnter={btnHover} onMouseLeave={btnLeave}>
              {slide === total-1 ? 'Choose your path' : 'Next'} <ChevronRight size={15}/>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Onboarding Layout (sidebar + header) ──────────────────────────────────────
const ONBOARDING_STEPS = [
  { label: 'Introduction',  icon: MessageSquare },
  { label: 'Setup',         icon: Database },
  { label: 'Building ERP',  icon: BarChart3 },
  { label: 'Dashboard',     icon: Rocket },
]

function OnboardingLayout({ activeStep, onFinish, children }) {
  return (
    <div style={{height:'100vh',display:'flex',flexDirection:'column',fontFamily:"'DM Sans',sans-serif"}}>
      {/* Header */}
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 24px',background:C.bg,borderBottom:`1px solid ${C.border}`,flexShrink:0,position:'relative',zIndex:10}}>
        <LogoMark size={26}/>
        <div style={{position:'absolute',left:'50%',transform:'translateX(-50%)',display:'flex',alignItems:'center',gap:8,color:C.text,fontWeight:600,fontSize:15}}>
          <MessageSquare size={15} style={{color:C.green}}/> Onboarding
        </div>
        <div title="Complete onboarding first"
          style={{...btnGhostStyle, opacity:0.35, cursor:'not-allowed', pointerEvents:'none', fontSize:12}}>
          <BarChart3 size={13}/> Dashboard
        </div>
      </header>

      {/* Body */}
      <div style={{flex:1,display:'flex',minHeight:0}}>
        {/* Sidebar */}
        <aside style={{width:220,flexShrink:0,background:C.surface,borderRight:`1px solid ${C.border}`,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'20px 16px',flex:1}}>
            <div style={{fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:16}}>Progress</div>
            {ONBOARDING_STEPS.map((step, i) => {
              const done   = i < activeStep
              const active = i === activeStep
              const Icon   = step.icon
              return (
                <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',borderRadius:R,marginBottom:4,
                  background:active?'rgba(17,185,129,0.1)':'transparent',
                  border:active?`1px solid rgba(17,185,129,0.2)`:'1px solid transparent',
                }}>
                  <div style={{width:24,height:24,borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,
                    background:done||active?'rgba(17,185,129,0.15)':'rgba(255,255,255,0.05)',
                  }}>
                    {done
                      ? <Check size={12} style={{color:C.green}}/>
                      : i > activeStep
                        ? <Lock size={11} style={{color:C.muted,opacity:0.5}}/>
                        : <Icon size={12} style={{color:C.green}}/>
                    }
                  </div>
                  <span style={{fontSize:13,fontWeight:active?600:400,color:done?C.green:active?C.text:C.muted}}>
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
          {/* Sidebar footer: Finish button */}
          <div style={{padding:16,borderTop:`1px solid ${C.border}`}}>
            <button onClick={onFinish} style={{...btn('green'),width:'100%',justifyContent:'center',fontSize:13,padding:'10px'}}
              onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-1px)';e.currentTarget.style.boxShadow='0 6px 20px rgba(17,185,129,0.4)'}}
              onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 4px 16px rgba(17,185,129,0.3)'}}>
              Finish Onboarding <ArrowRight size={14}/>
            </button>
          </div>
        </aside>

        {/* Main content */}
        <div style={{flex:1,minHeight:0,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ── Chat Phase ────────────────────────────────────────────────────────────────
const CHAT_STEPPER = [
  { label: 'Sign up' },
  { label: 'Onboarding' },
  { label: 'Building ERP' },
  { label: 'Dashboard' },
]

function ChatPhase({ user, onDashboard }) {
  const initialized  = useRef(false)
  const [step, setStep]       = useState(1)   // 0=done,1=active,2=building,3=dashboard
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress]     = useState(0)
  const [done, setDone]             = useState(false)

  // Initialize n8n chat
  useEffect(() => {
    if (initialized.current) return; initialized.current = true
    localStorage.removeItem('n8n-chat/sessionId')  // clear any previous session
    createChat({
      webhookUrl: N8N_CHAT_URL, mode:'fullscreen', target:'#n8n-chat-container',
      showWelcomeScreen: false,
      sessionId: user.id,          // scope session to this authenticated user
      loadPreviousSession: false,  // onboarding always starts fresh
      initialMessages:["Welcome to Grundstein AI! 👋 I'm setting up your custom ERP. Tell me about your business — what's the name of your company?"],
      i18n:{en:{title:'',subtitle:'',inputPlaceholder:'Enter message...',getStarted:'Start',footer:''}},
    })
  }, [])

  // Poll Supabase — when n8n creates a betrieb, advance to "Building ERP"
  useEffect(() => {
    const id = setInterval(async () => {
      const twoMinAgo = new Date(Date.now() - 120000).toISOString()
      const { data } = await supabase.from('betriebe').select('id').is('user_id',null).gte('created_at',twoMinAgo).limit(1)
      if (data?.length > 0) { clearInterval(id); startProcessing() }
    }, 3000)
    return () => clearInterval(id)
  }, [])

  function startProcessing() {
    setStep(2); setProcessing(true)
    const id = setInterval(() => {
      setProgress(prev => {
        const delta = prev < 60 ? 1.4 : prev < 85 ? 0.6 : 0.3
        const next = Math.min(100, prev + delta)
        if (next >= 100) { clearInterval(id); setDone(true); setStep(3) }
        return next
      })
    }, 80)
  }

  const STAGES = ['Analyzing your business profile…','Setting up your database schema…','Configuring your invoice workflows…','Finalizing your ERP…']
  const stageIdx = progress < 25 ? 0 : progress < 55 ? 1 : progress < 82 ? 2 : 3

  return (
    <div style={{minHeight:'100vh',background:C.bg,display:'flex',flexDirection:'column',fontFamily:"'DM Sans',sans-serif"}}>
      {/* Header */}
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 32px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
        <LogoMark size={26}/>
        <div style={{fontSize:12,color:C.muted}}>{user?.email}</div>
      </header>

      {/* Body */}
      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:40,padding:'32px',minHeight:0}}>

        {/* Vertical stepper */}
        <div style={{width:180,flexShrink:0,display:'flex',flexDirection:'column',gap:0}}>
          {CHAT_STEPPER.map((s,i) => {
            const isDone   = i < step
            const isActive = i === step
            return (
              <div key={i} style={{display:'flex',alignItems:'flex-start',gap:14}}>
                {/* Line + dot column */}
                <div style={{display:'flex',flexDirection:'column',alignItems:'center',width:20}}>
                  <div style={{
                    width: isActive ? 12 : 10,
                    height: isActive ? 12 : 10,
                    borderRadius:'50%',
                    marginTop:2,
                    background: isDone||isActive ? C.green : C.border,
                    flexShrink:0,
                    boxShadow: isActive ? `0 0 0 4px rgba(17,185,129,0.2)` : 'none',
                    transition:'all 0.3s',
                    position:'relative',
                  }}>
                    {isDone && (
                      <svg width="10" height="10" viewBox="0 0 10 10" style={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)'}}>
                        <path d="M2 5l2 2 4-4" stroke="#0F1B2D" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  {i < CHAT_STEPPER.length-1 && (
                    <div style={{width:2,height:36,background:isDone?C.green:C.border,transition:'background 0.4s',marginTop:4}}/>
                  )}
                </div>
                {/* Label */}
                <div style={{paddingBottom:i<CHAT_STEPPER.length-1?36:0}}>
                  <span style={{fontSize:14,fontWeight:isActive?600:400,color:isDone?C.green:isActive?C.text:C.muted,transition:'color 0.3s'}}>
                    {s.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Chat card */}
        <div style={{flex:1,maxWidth:1100,height:'75vh',display:'flex',flexDirection:'column',borderRadius:24,background:C.surface,border:'1px solid rgba(255,255,255,0.06)',boxShadow:'0 24px 80px rgba(0,0,0,0.4)',overflow:'hidden'}}>
          {/* Card top bar */}
          <div style={{display:'flex',alignItems:'center',gap:10,padding:'14px 20px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
            <GrundsteinLogo size={20}/>
            <span style={{fontSize:13,color:C.muted}}>{processing ? (done ? 'ERP ready' : 'Building your ERP…') : 'Setting up your ERP'}</span>
            {processing && !done && <Loader2 size={13} style={{color:C.green,animation:'spin 1s linear infinite',marginLeft:'auto'}}/>}
          </div>

          {/* n8n chat — hidden (not unmounted) once processing starts so the widget stays initialised */}
          <div id="n8n-chat-container" style={{flex:1,minHeight:0,width:'100%',display:processing?'none':'flex',flexDirection:'column'}}/>

          {/* Processing overlay — only visible after chat finishes */}
          {processing && (
            <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'40px 48px',textAlign:'center',background:C.surface}}>
              {!done ? (
                <>
                  <div style={{marginBottom:28}}><LogoMark size={32}/></div>
                  <Loader2 size={40} style={{color:C.green,animation:'spin 1s linear infinite',marginBottom:24}}/>
                  <div style={{fontSize:22,fontWeight:700,color:C.text,marginBottom:10}}>Building your ERP…</div>
                  <div style={{fontSize:14,color:C.muted,marginBottom:36,minHeight:20}}>{STAGES[stageIdx]}</div>
                  <div style={{width:'100%',maxWidth:400}}>
                    <div style={{background:C.surface2,borderRadius:4,height:6,overflow:'hidden'}}>
                      <div style={{height:'100%',borderRadius:4,width:`${Math.round(progress)}%`,background:`linear-gradient(90deg,${C.green},#34d399)`,transition:'width 0.08s linear'}}/>
                    </div>
                    <div style={{fontSize:12,color:C.muted,marginTop:8,textAlign:'right'}}>{Math.round(progress)}%</div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{width:72,height:72,borderRadius:'50%',background:'rgba(17,185,129,0.15)',border:`2px solid rgba(17,185,129,0.4)`,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:28}}>
                    <Check size={36} style={{color:C.green}}/>
                  </div>
                  <div style={{fontSize:24,fontWeight:700,color:C.text,marginBottom:10}}>Your ERP is ready! 🎉</div>
                  <div style={{fontSize:14,color:C.muted,marginBottom:36}}>Your personalized dashboard is set up and waiting for you.</div>
                  <button onClick={onDashboard} style={{...btn(),padding:'14px 36px',fontSize:16}}
                    onMouseEnter={btnHover} onMouseLeave={btnLeave}>
                    Open Dashboard <ArrowRight size={17}/>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Caption */}
      <div style={{textAlign:'center',padding:'0 0 20px',fontSize:11,color:C.muted,opacity:0.6}}>Powered by Grundstein AI</div>

      <style>{`
        html,body,#root{height:100%;margin:0;padding:0;border:none!important;outline:none!important;box-shadow:none!important}
        #n8n-chat-container{
          --chat--color-primary:${C.green};
          --chat--body--background:${C.surface};
          --chat--message--bot--background:${C.surface2};
          --chat--message--bot--color:${C.text};
          --chat--message--user--background:${C.green};
          --chat--message--user--color:#fff;
          --chat--input--background:${C.surface2};
          --chat--input--color:${C.text};
          --chat--input--border:1px solid rgba(255,255,255,0.1);
          --chat--input--border-active:1px solid ${C.green};
          --chat--button--background:${C.green};
          --chat--footer--background:${C.surface};
          background:${C.surface}!important;
        }
        #n8n-chat-container .chat-header{display:none!important}
        #n8n-chat-container .chat-container{border:none!important;border-radius:0!important;overflow:hidden;background:${C.surface}!important}
        #n8n-chat-container .chat-body{background:${C.surface}!important}
        #n8n-chat-container .chat-messages-list{background:${C.surface}!important}
        #n8n-chat-container .chat-footer{background:${C.surface}!important}
        #n8n-chat-container input{color:${C.text}!important;background:${C.surface2}!important}
        #n8n-chat-container textarea{background:#ffffff!important;color:#1a1d2e!important;border-radius:12px!important}
        .chat-input textarea{background:#ffffff!important;color:#1a1d2e!important}
        .chat-textarea{background:#ffffff!important;color:#1a1d2e!important}
        [class*="chat"] textarea{background:#ffffff!important;color:#1a1d2e!important}
        #n8n-chat-container .chat-input{background:#ffffff!important;color:#1a1d2e!important;border:none!important}
        #n8n-chat-container .chat-input::placeholder{color:#94a3b8!important}
        #n8n-chat-container .chat-input-container{background:${C.surface}!important}
        #n8n-chat-container .chat-input-send-button{color:${C.green}!important}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
      `}</style>
    </div>
  )
}

// ── Onboarding Form ───────────────────────────────────────────────────────────
const EMPLOYEE_OPTIONS = ['1–5','6–20','21–50','50+']
const COUNTRY_OPTIONS  = ['Germany','Austria','Switzerland','Other']
const PAYMENT_OPTIONS  = ['14 days','30 days','45 days','60 days']

function OnboardingForm({ onFinish }) {
  const [form, setForm] = useState({
    company:'', trade:'', employees:'1–5', country:'Germany',
    services:'', rateJourneyman:'', rateMaster:'', payment:'30 days', datev:false,
  })
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm(f => ({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value}))

  function validate() {
    if (!form.company.trim()) return 'Please enter your company name.'
    if (!form.trade.trim())   return 'Please enter your trade / industry.'
    return null
  }

  function downloadPDF() {
    const rows = [
      ['Company name',   form.company],
      ['Trade / industry',form.trade],
      ['Employees',      form.employees],
      ['Country',        form.country],
      ['Main services',  form.services||'—'],
      ['Hourly rate — Journeyman',form.rateJourneyman ? `€${form.rateJourneyman}/h` : '—'],
      ['Hourly rate — Master',    form.rateMaster     ? `€${form.rateMaster}/h`     : '—'],
      ['Payment terms',  form.payment],
      ['DATEV export',   form.datev ? 'Yes' : 'No'],
    ]
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Grundstein AI — Onboarding Form</title>
<style>
  body{font-family:Arial,sans-serif;max-width:720px;margin:40px auto;color:#1a1a2e;font-size:14px}
  h1{color:#3B82F6;margin-bottom:4px;font-size:22px}
  .sub{color:#64748b;margin-bottom:32px;font-size:13px}
  table{width:100%;border-collapse:collapse}
  th,td{text-align:left;padding:12px 14px;border-bottom:1px solid #e9ebf0;vertical-align:top}
  th{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#64748b;font-weight:600;width:200px;background:#f8f9fb}
  td{font-size:14px;min-height:32px}
  .answer{min-height:36px}
  @media print{body{margin:20px}}
</style></head><body>
<h1>Grundstein AI</h1>
<p class="sub">Business Onboarding Form — complete and return to finish your setup.</p>
<table>${rows.map(([k,v])=>`<tr><th>${k}</th><td class="answer">${v.replace(/</g,'&lt;')}</td></tr>`).join('')}</table>
</body></html>`
    const win = window.open('','_blank')
    if (!win) { alert('Please allow pop-ups to download the form.'); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 250)
  }

  function handleSubmit() {
    const err = validate()
    if (err) { setError(err); return }
    setError('')
    onFinish()
  }

  const inputStyle = {width:'100%',padding:'9px 12px',borderRadius:R,border:`1.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:'none',boxSizing:'border-box',transition:'border-color 0.15s'}
  const labelStyle = {fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.07em',display:'block',marginBottom:5}
  const field = (k, label, el) => (
    <div style={{marginBottom:16}}>
      <label style={labelStyle}>{label}</label>
      {el}
    </div>
  )

  return (
    <OnboardingLayout activeStep={1} onFinish={onFinish}>
      <div style={{flex:1,overflowY:'auto',padding:'28px 36px'}}>
        <div style={{maxWidth:680}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24,flexWrap:'wrap',gap:12}}>
            <div>
              <h2 style={{fontSize:20,fontWeight:700,color:C.text,marginBottom:4}}>Business information</h2>
              <p style={{fontSize:13,color:C.muted}}>Fill in the form below or download it, complete it offline, and upload it back.</p>
            </div>
            <button onClick={downloadPDF} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
              <FileDown size={13}/> Download as PDF
            </button>
          </div>

          <div style={{background:C.surface,borderRadius:R,border:`1px solid ${C.border}`,padding:'24px'}}>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 20px'}}>
              {field('company','Company name *',
                <input value={form.company} onChange={set('company')} placeholder="Müller GmbH" style={inputStyle}
                  onFocus={e=>e.target.style.borderColor=C.blue} onBlur={e=>e.target.style.borderColor=C.border}/>
              )}
              {field('trade','Trade / industry *',
                <input value={form.trade} onChange={set('trade')} placeholder="Electrical installation" style={inputStyle}
                  onFocus={e=>e.target.style.borderColor=C.blue} onBlur={e=>e.target.style.borderColor=C.border}/>
              )}
              {field('employees','Number of employees',
                <select value={form.employees} onChange={set('employees')} style={{...inputStyle,cursor:'pointer'}}>
                  {EMPLOYEE_OPTIONS.map(o=><option key={o}>{o}</option>)}
                </select>
              )}
              {field('country','Country',
                <select value={form.country} onChange={set('country')} style={{...inputStyle,cursor:'pointer'}}>
                  {COUNTRY_OPTIONS.map(o=><option key={o}>{o}</option>)}
                </select>
              )}
            </div>

            {field('services','Main services offered',
              <textarea value={form.services} onChange={set('services')} placeholder="e.g. New installations, maintenance, emergency repairs..." rows={3}
                style={{...inputStyle,resize:'vertical',lineHeight:1.5}}
                onFocus={e=>e.target.style.borderColor=C.blue} onBlur={e=>e.target.style.borderColor=C.border}/>
            )}

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'0 20px'}}>
              {field('rateJourneyman','Hourly rate — Journeyman (€/h)',
                <input type="number" min="0" value={form.rateJourneyman} onChange={set('rateJourneyman')} placeholder="65" style={inputStyle}
                  onFocus={e=>e.target.style.borderColor=C.blue} onBlur={e=>e.target.style.borderColor=C.border}/>
              )}
              {field('rateMaster','Hourly rate — Master (€/h)',
                <input type="number" min="0" value={form.rateMaster} onChange={set('rateMaster')} placeholder="85" style={inputStyle}
                  onFocus={e=>e.target.style.borderColor=C.blue} onBlur={e=>e.target.style.borderColor=C.border}/>
              )}
              {field('payment','Payment terms',
                <select value={form.payment} onChange={set('payment')} style={{...inputStyle,cursor:'pointer'}}>
                  {PAYMENT_OPTIONS.map(o=><option key={o}>{o}</option>)}
                </select>
              )}
            </div>

            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:24}}>
              <input type="checkbox" id="datev" checked={form.datev} onChange={set('datev')}
                style={{width:16,height:16,accentColor:C.green,cursor:'pointer'}}/>
              <label htmlFor="datev" style={{fontSize:14,color:C.text,cursor:'pointer'}}>
                DATEV export required <span style={{color:C.muted,fontSize:12}}>(German accounting standard)</span>
              </label>
            </div>

            {error && <div style={{background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.25)',borderRadius:R,padding:'9px 13px',marginBottom:16,color:'#f87171',fontSize:13}}>{error}</div>}

            <div style={{display:'flex',gap:12,justifyContent:'flex-end'}}>
              <button onClick={downloadPDF} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}>
                <FileDown size={13}/> Save as PDF
              </button>
              <button onClick={handleSubmit} style={{...btn('blue'),padding:'11px 28px'}}
                onMouseEnter={btnHover} onMouseLeave={btnLeave}>
                Submit & Continue <ArrowRight size={15}/>
              </button>
            </div>
          </div>
        </div>
      </div>
    </OnboardingLayout>
  )
}

// ── Processing Screen ─────────────────────────────────────────────────────────
const PROCESSING_STAGES = [
  'Analyzing your business profile…',
  'Setting up your database schema…',
  'Configuring your invoice workflows…',
  'Finalizing your ERP…',
]

function ProcessingScreen({ onComplete }) {
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const id = setInterval(() => {
      setProgress(prev => {
        const delta = prev < 60 ? 1.4 : prev < 85 ? 0.6 : 0.3   // always progresses
        const next = Math.min(100, prev + delta)
        if (next >= 100) {
          clearInterval(id)
          setDone(true)
          setTimeout(onComplete, 1500)   // auto-redirect 1.5s after completion
        }
        return next
      })
    }, 80)
    return () => clearInterval(id)
  }, [])

  const stageIdx = progress < 25 ? 0 : progress < 55 ? 1 : progress < 82 ? 2 : 3
  const pct = Math.round(progress)

  return (
    <div style={{minHeight:'100vh',background:C.bg,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',fontFamily:"'DM Sans',sans-serif",padding:40}}>
      <div style={{marginBottom:40}}><LogoMark size={32}/></div>
      <div style={{width:'100%',maxWidth:480,textAlign:'center'}}>
        {!done ? (
          <>
            <div style={{width:64,height:64,borderRadius:R,background:'rgba(59,130,246,0.1)',border:`1px solid rgba(59,130,246,0.2)`,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 24px'}}>
              <Loader2 size={28} style={{color:C.blue,animation:'spin 1s linear infinite'}}/>
            </div>
            <h2 style={{fontSize:24,fontWeight:700,color:C.text,marginBottom:8}}>Building your ERP…</h2>
            <p style={{color:C.muted,fontSize:15,marginBottom:32}}>{PROCESSING_STAGES[stageIdx]}</p>
          </>
        ) : (
          <>
            <div style={{width:64,height:64,borderRadius:R,background:'rgba(17,185,129,0.15)',border:`1px solid rgba(17,185,129,0.3)`,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 24px'}}>
              <Check size={28} style={{color:C.green}}/>
            </div>
            <h2 style={{fontSize:24,fontWeight:700,color:C.text,marginBottom:8}}>Your ERP is ready! 🎉</h2>
            <p style={{color:C.muted,fontSize:15,marginBottom:32}}>Everything is set up. Open your dashboard to get started.</p>
          </>
        )}

        {/* Progress bar */}
        <div style={{background:C.surface2,borderRadius:4,height:6,marginBottom:12,overflow:'hidden'}}>
          <div style={{height:'100%',borderRadius:4,width:`${pct}%`,background:`linear-gradient(90deg,${C.blue},${C.green})`,transition:'width 0.08s linear'}}/>
        </div>
        <div style={{fontSize:12,color:C.muted,marginBottom:32,textAlign:'right'}}>{pct}%</div>

        {done && (
          <button onClick={onComplete} style={{...btn('green'),padding:'14px 36px',fontSize:16}}
            onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow='0 8px 28px rgba(17,185,129,0.45)'}}
            onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 4px 16px rgba(17,185,129,0.3)'}}>
            Open your Dashboard <ArrowRight size={17}/>
          </button>
        )}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard({ user, onReset, onLogout }) {
  const [betriebe, setBetriebe] = useState([])
  const [activeBetrieb, setActiveBetrieb] = useState(null)
  const [rechnungen, setRechnungen] = useState([])
  const [positionen, setPositionen] = useState({})
  const [expandedInvoice, setExpandedInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [flashId, setFlashId] = useState(null)
  const [reminderSent, setReminderSent] = useState({})
  const [reminderLoading, setReminderLoading] = useState(null)
  const fileRef = useRef(null)

  useEffect(()=>{loadBetriebe()},[])
  useEffect(()=>{if(activeBetrieb)loadRechnungen(activeBetrieb.id)},[activeBetrieb])

  async function loadBetriebe() {
    setLoading(true)
    await supabase.from('betriebe').update({user_id:user.id}).is('user_id',null)
    const {data} = await supabase.from('betriebe').select('*').eq('user_id',user.id).order('created_at',{ascending:false})
    setBetriebe(data||[]); if(data?.length>0) setActiveBetrieb(data[0]); setLoading(false)
  }
  async function loadRechnungen(betriebId) {
    const {data} = await supabase.from('rechnungen').select('*,kunden(firmenname,ansprechpartner,email)').eq('betrieb_id',betriebId).order('rechnungsdatum',{ascending:false})
    setRechnungen(data||[])
  }

  async function sendReminder(r) {
    setReminderLoading(r.id)
    try {
      const res = await fetch(N8N_REMINDER_URL, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          customer_name:  r.kunden?.firmenname || '',
          customer_email: r.kunden?.email      || '',
          invoice_number: r.rechnung_nr,
          amount:         r.brutto_betrag,
          due_date:       r.faellig_am,
          business_name:  activeBetrieb.firmenname,
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setReminderSent(prev => ({...prev, [r.id]: 'sent'}))
    } catch {
      setReminderSent(prev => ({...prev, [r.id]: 'failed'}))
    }
    setReminderLoading(null)
  }
  async function loadPositionen(rechnungId) {
    if(positionen[rechnungId]) return
    const {data} = await supabase.from('positionen').select('*').eq('rechnung_id',rechnungId).order('position_nr')
    if(data) setPositionen(prev=>({...prev,[rechnungId]:data}))
  }
  function toggleInvoice(id){if(expandedInvoice===id){setExpandedInvoice(null)}else{setExpandedInvoice(id);loadPositionen(id)}}

  async function handleFile(file) {
    if(!file||!file.name.endsWith('.csv')){alert('Please upload a CSV file.');return}
    setUploading(true)
    try {
      const text=await file.text(); const lines=text.split('\n').filter(l=>l.trim())
      if(lines.length<2) throw new Error('Empty file')
      const headers=lines[0].split(';').map(h=>h.trim().toLowerCase()); let imported=0
      for(const row of lines.slice(1)){
        const cols=row.split(';').map(c=>c.trim()); if(cols.length<3) continue
        const gv=(keys)=>{for(const k of keys){const i=headers.indexOf(k);if(i!==-1&&cols[i])return cols[i]}return null}
        const nr=gv(['invoice_nr','rechnung_nr','rechnungsnummer','invoice_number','nr'])||`IMP-${Date.now()}-${imported}`
        const netto=parseFloat((gv(['net','net_amount','netto','netto_betrag','betrag'])||'0').replace(',','.'))
        const mwst=parseFloat((gv(['vat','vat_rate','mwst','mwst_satz','tax'])||'19').replace(',','.'))
        const mb=netto*(mwst/100); const brutto=netto+mb
        const {data,error}=await supabase.from('rechnungen').insert({
          betrieb_id:activeBetrieb.id,rechnung_nr:nr,netto_betrag:netto,mwst_satz:mwst,
          mwst_betrag:Math.round(mb*100)/100,brutto_betrag:Math.round(brutto*100)/100,
          rechnungsdatum:gv(['date','invoice_date','datum','rechnungsdatum'])||new Date().toISOString().split('T')[0],
          faellig_am:gv(['due','faellig','faellig_am'])||null,
          status:gv(['status'])||'open',quelle:'csv_import',notizen:`Imported from ${file.name}`,
        }).select()
        if(!error&&data){imported++;setFlashId(data[0].id)}
      }
      await loadRechnungen(activeBetrieb.id); setTimeout(()=>setFlashId(null),3000)
      alert(`${imported} invoice(s) imported!`)
    }catch(e){alert('Import failed: '+e.message)}
    setUploading(false)
  }
  const onDrop=useCallback((e)=>{e.preventDefault();setDragOver(false);handleFile(e.dataTransfer.files?.[0])},[activeBetrieb])

  const offene=rechnungen.filter(r=>['offen','open'].includes(r.status))
  const ueberfaellige=rechnungen.filter(r=>['ueberfaellig','overdue'].includes(r.status))
  const totalUmsatz=rechnungen.reduce((s,r)=>s+Number(r.brutto_betrag||0),0)
  const offenerBetrag=offene.reduce((s,r)=>s+Number(r.brutto_betrag||0),0)
  const ueberfaelligerBetrag=ueberfaellige.reduce((s,r)=>s+Number(r.brutto_betrag||0),0)

  const thStyle={textAlign:'left',padding:'11px 16px',fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.06em',borderBottom:`1px solid ${C.border}`,background:C.surface2}
  const tdStyle=(f)=>({padding:'13px 16px',borderBottom:`1px solid ${C.border}`,background:f?'rgba(59,130,246,0.06)':'transparent',transition:'background 0.2s',color:C.text})

  if(loading) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:C.bg,fontFamily:"'DM Sans',sans-serif"}}>
      <Loader2 size={32} style={{color:C.blue,animation:'spin 1s linear infinite'}}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  if(betriebe.length===0) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:C.bg,fontFamily:"'DM Sans',sans-serif"}}>
      <div style={{textAlign:'center',maxWidth:420}}>
        <div style={{width:64,height:64,borderRadius:R,background:'rgba(59,130,246,0.1)',border:`1px solid rgba(59,130,246,0.2)`,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 20px'}}>
          <Building2 size={28} style={{color:C.blue}}/>
        </div>
        <h2 style={{fontSize:22,fontWeight:700,marginBottom:8,color:C.text}}>No business set up yet</h2>
        <p style={{color:C.muted,fontSize:15,lineHeight:1.6,marginBottom:24}}>Start the onboarding first to set up your business.</p>
        <div style={{display:'flex',gap:12,justifyContent:'center'}}>
          <button onClick={onReset} style={btn('blue')} onMouseEnter={btnHover} onMouseLeave={btnLeave}>Go to Onboarding</button>
          <button onClick={loadBetriebe} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}><RefreshCw size={13}/> Refresh</button>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  return (
    <div style={{minHeight:'100vh',background:C.bg,color:C.text,fontFamily:"'DM Sans',sans-serif"}}>
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 28px',background:C.bg,borderBottom:`1px solid ${C.border}`,position:'sticky',top:0,zIndex:10}}>
        <div style={{display:'flex',alignItems:'center',gap:16}}>
          <LogoMark size={26}/>
          <span style={{color:C.border,fontSize:16}}>/</span>
          <span style={{color:C.muted,fontSize:13}}>BillForge</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          <span style={{fontSize:12,color:C.muted}}>{user?.email}</span>
          <button onClick={()=>{loadBetriebe();if(activeBetrieb)loadRechnungen(activeBetrieb.id)}} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}><RefreshCw size={13}/></button>
          <button onClick={onLogout} style={btnGhostStyle} onMouseEnter={btnGhostHover} onMouseLeave={btnGhostLeave}><LogOut size={13}/> Sign out</button>
        </div>
      </header>
      <div style={{maxWidth:1200,margin:'0 auto',padding:'24px 28px'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',background:C.surface,padding:'14px 20px',borderRadius:R,border:`1px solid ${C.border}`,marginBottom:20,flexWrap:'wrap',gap:12}}>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <Building2 size={17} style={{color:C.blue}}/>
            <div>
              <div style={{fontWeight:600,fontSize:15,color:C.text}}>{activeBetrieb.firmenname}</div>
              <div style={{fontSize:12,color:C.muted}}>{activeBetrieb.gewerk} • {activeBetrieb.mitarbeiter} Employees • {activeBetrieb.land==='DE'?'Germany':activeBetrieb.land==='AT'?'Austria':'Switzerland'}</div>
            </div>
          </div>
          <div style={{display:'flex',gap:16,fontSize:12,color:C.muted,flexWrap:'wrap'}}>
            {activeBetrieb.stundensatz_geselle&&<span>Journeyman: {fmt(activeBetrieb.stundensatz_geselle)}/h</span>}
            {activeBetrieb.stundensatz_meister&&<span>Master: {fmt(activeBetrieb.stundensatz_meister)}/h</span>}
            {activeBetrieb.zahlungsziel_tage&&<span>Payment terms: {activeBetrieb.zahlungsziel_tage} days</span>}
            {activeBetrieb.datev_export&&<span style={{color:C.green,fontWeight:600}}>DATEV ✓</span>}
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:20}}>
          {[
            {icon:FileText,    label:'Invoices',     value:rechnungen.length,         color:C.blue},
            {icon:Euro,        label:'Total revenue', value:fmt(totalUmsatz),          color:C.green},
            {icon:Clock,       label:'Open',          value:fmt(offenerBetrag),        color:C.orange,sub:`${offene.length} invoice${offene.length!==1?'s':''}`},
            {icon:AlertTriangle,label:'Overdue',      value:fmt(ueberfaelligerBetrag), color:C.red,   sub:`${ueberfaellige.length} invoice${ueberfaellige.length!==1?'s':''}`},
          ].map((stat,i)=>(
            <div key={i} style={{padding:'18px 20px',borderRadius:R,background:C.surface,border:`1px solid ${C.border}`}}>
              <div style={{fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:8,display:'flex',alignItems:'center',gap:5}}>
                <stat.icon size={12} style={{color:stat.color}}/>{stat.label}
              </div>
              <div style={{fontSize:22,fontWeight:700,letterSpacing:'-0.02em',color:stat.color}}>{stat.value}</div>
              {stat.sub&&<div style={{fontSize:12,color:C.muted,marginTop:3}}>{stat.sub}</div>}
            </div>
          ))}
        </div>

        {ueberfaellige.length > 0 && (
          <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px 16px',marginBottom:16,borderRadius:R,background:'rgba(239,68,68,0.08)',borderLeft:`3px solid ${C.red}`}}>
            <AlertTriangle size={15} style={{color:C.red,flexShrink:0}}/>
            <span style={{fontSize:13,color:C.text}}>
              <strong style={{color:C.red}}>{ueberfaellige.length} overdue invoice{ueberfaellige.length!==1?'s':''}</strong>
              {' '}— send reminders to collect <strong>{fmt(ueberfaelligerBetrag)}</strong>
            </span>
          </div>
        )}

        <div style={{background:C.surface,borderRadius:R,border:`1px solid ${C.border}`,overflow:'hidden',marginBottom:20}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 20px',borderBottom:`1px solid ${C.border}`}}>
            <span style={{fontWeight:600,fontSize:15,color:C.text}}>Invoices</span>
            <span style={{fontSize:12,color:C.muted}}>{rechnungen.length} Entries</span>
          </div>
          {rechnungen.length===0?(
            <div style={{padding:48,textAlign:'center',color:C.muted}}>
              <FileText size={32} style={{marginBottom:12,opacity:0.3}}/>
              <p style={{marginBottom:4}}>No invoices yet.</p>
              <p style={{fontSize:13}}>Import invoices via the CSV upload below.</p>
            </div>
          ):(
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
              <thead><tr>{['','No.','Customer','Net','VAT','Gross','Date','Due','Status','Source','Action'].map((h,i)=><th key={i} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>
                {rechnungen.map(r=>(<>
                  <tr key={r.id} onClick={()=>toggleInvoice(r.id)} style={{cursor:'pointer'}}
                    onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.03)'}
                    onMouseLeave={e=>e.currentTarget.style.background=flashId===r.id?'rgba(59,130,246,0.06)':'transparent'}>
                    <td style={tdStyle(flashId===r.id)}><ChevronDown size={13} style={{color:C.muted,transform:expandedInvoice===r.id?'rotate(180deg)':'rotate(0)',transition:'transform 0.2s'}}/></td>
                    <td style={tdStyle(flashId===r.id)}><span style={{fontFamily:"'JetBrains Mono',monospace",fontSize:13}}>{r.rechnung_nr}</span></td>
                    <td style={tdStyle(flashId===r.id)}><strong>{r.kunden?.firmenname||'—'}</strong></td>
                    <td style={{...tdStyle(flashId===r.id),fontFamily:"'JetBrains Mono',monospace",fontSize:13}}>{fmt(r.netto_betrag)}</td>
                    <td style={{...tdStyle(flashId===r.id),fontSize:12,color:C.muted}}>{r.mwst_satz}%</td>
                    <td style={{...tdStyle(flashId===r.id),fontFamily:"'JetBrains Mono',monospace",fontSize:13,fontWeight:600,color:C.green}}>{fmt(r.brutto_betrag)}</td>
                    <td style={{...tdStyle(flashId===r.id),color:C.muted,fontSize:13}}>{fmtDate(r.rechnungsdatum)}</td>
                    <td style={{...tdStyle(flashId===r.id),color:C.muted,fontSize:13}}>{fmtDate(r.faellig_am)}</td>
                    <td style={tdStyle(flashId===r.id)}><StatusBadge status={r.status}/></td>
                    <td style={{...tdStyle(flashId===r.id),fontSize:11,color:C.muted}}>{r.quelle==='csv_import'?'📄 CSV':'✏️ Manual'}</td>
                    <td style={tdStyle(flashId===r.id)} onClick={e=>e.stopPropagation()}>
                      {['ueberfaellig','overdue'].includes(r.status) ? (() => {
                        const state = reminderSent[r.id]
                        const isLoading = reminderLoading === r.id
                        if (state === 'sent')
                          return <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'5px 12px',borderRadius:R,background:'rgba(17,185,129,0.15)',color:C.green,fontSize:12,fontWeight:600}}>✓ Sent</span>
                        if (state === 'failed')
                          return <button onClick={()=>sendReminder(r)} style={{padding:'5px 12px',borderRadius:R,border:'none',background:'rgba(239,68,68,0.15)',color:C.red,fontSize:12,fontWeight:600,cursor:'pointer'}}>Failed — Retry</button>
                        return (
                          <button onClick={()=>sendReminder(r)} disabled={isLoading}
                            style={{display:'inline-flex',alignItems:'center',gap:5,padding:'6px 14px',borderRadius:R,border:'none',background:C.orange,color:'#fff',fontSize:12,fontWeight:600,cursor:isLoading?'not-allowed':'pointer',opacity:isLoading?0.7:1,transition:'opacity 0.15s,transform 0.15s'}}
                            onMouseEnter={e=>{if(!isLoading)e.currentTarget.style.transform='translateY(-1px)'}}
                            onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                            {isLoading ? <Loader2 size={11} style={{animation:'spin 1s linear infinite'}}/> : <AlertTriangle size={11}/>}
                            {isLoading ? 'Sending…' : 'Send Reminder'}
                          </button>
                        )
                      })() : <span style={{color:C.muted,fontSize:13}}>—</span>}
                    </td>
                  </tr>
                  {expandedInvoice===r.id&&(
                    <tr key={r.id+'-d'}><td colSpan={11} style={{padding:0,background:C.surface2}}>
                      <div style={{padding:'16px 24px 16px 48px'}}>
                        <div style={{fontSize:11,fontWeight:600,color:C.muted,textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:12}}>Line items</div>
                        {positionen[r.id]?(positionen[r.id].length>0?(
                          <table style={{width:'100%',fontSize:13,borderCollapse:'collapse'}}>
                            <thead><tr>{['Pos.','Description','Qty','Unit','Unit price','Total'].map((h,i)=><th key={i} style={{...thStyle,padding:'6px 12px'}}>{h}</th>)}</tr></thead>
                            <tbody>{positionen[r.id].map(p=>(
                              <tr key={p.id}>
                                <td style={{padding:'8px 12px',color:C.muted}}>{p.position_nr}</td>
                                <td style={{padding:'8px 12px',color:C.text}}>{p.beschreibung}</td>
                                <td style={{padding:'8px 12px',fontFamily:"'JetBrains Mono',monospace",color:C.text}}>{p.menge}</td>
                                <td style={{padding:'8px 12px',color:C.muted}}>{p.einheit}</td>
                                <td style={{padding:'8px 12px',fontFamily:"'JetBrains Mono',monospace",color:C.text}}>{fmt(p.einzelpreis)}</td>
                                <td style={{padding:'8px 12px',fontFamily:"'JetBrains Mono',monospace",fontWeight:600,color:C.green}}>{fmt(p.gesamt)}</td>
                              </tr>
                            ))}</tbody>
                          </table>
                        ):<p style={{color:C.muted,fontSize:13}}>No line items.</p>):<Loader2 size={15} style={{color:C.blue,animation:'spin 1s linear infinite'}}/>}
                        {r.notizen&&<p style={{marginTop:12,fontSize:12,color:C.muted,fontStyle:'italic'}}>📝 {r.notizen}</p>}
                      </div>
                    </td></tr>
                  )}
                </>))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{padding:'32px 24px',borderRadius:R,border:`2px dashed ${dragOver?C.blue:C.border}`,background:dragOver?'rgba(59,130,246,0.05)':C.surface,textAlign:'center',cursor:'pointer',transition:'border-color 0.2s, background 0.2s'}}
          onClick={()=>fileRef.current?.click()}
          onDragOver={e=>{e.preventDefault();setDragOver(true)}}
          onDragLeave={()=>setDragOver(false)}
          onDrop={onDrop}
          onMouseEnter={e=>{if(!dragOver)e.currentTarget.style.borderColor='rgba(59,130,246,0.4)'}}
          onMouseLeave={e=>{if(!dragOver)e.currentTarget.style.borderColor=C.border}}>
          <input ref={fileRef} type="file" accept=".csv" style={{display:'none'}} onChange={e=>handleFile(e.target.files?.[0])}/>
          {uploading?(
            <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:10}}>
              <Loader2 size={26} style={{color:C.blue,animation:'spin 1s linear infinite'}}/>
              <span style={{fontSize:14,fontWeight:500,color:C.blue}}>Importing…</span>
            </div>
          ):(
            <>
              <Upload size={26} style={{color:dragOver?C.blue:C.muted,marginBottom:10,transition:'color 0.2s'}}/>
              <div style={{fontSize:15,fontWeight:600,color:C.text,marginBottom:4}}>Import invoices</div>
              <div style={{fontSize:13,color:C.muted}}>Drag CSV here — invoice_nr;net;vat;date;due;status</div>
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} *{margin:0;padding:0;box-sizing:border-box} html,body,#root{margin:0;padding:0;border:none!important;outline:none!important;box-shadow:none!important;background:${C.bg}}`}</style>
    </div>
  )
}

// ── App root ──────────────────────────────────────────────────────────────────
const APP_PATHS = ['/dashboard','/rechnungen','/auftraege','/kunden','/angebote','/dokumente','/einstellungen','/planung','/mitarbeiter']

export default function App() {
  const [user, setUser]           = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [phase, setPhase]         = useState('landing')

  useEffect(() => {
    supabase.auth.getSession().then(async ({data:{session}}) => {
      const u = session?.user || null
      setUser(u)
      setAuthChecked(true)
      // If user is already authenticated and navigated directly to an app path, skip landing/auth screens
      if (u && APP_PATHS.some(p => window.location.pathname.startsWith(p))) {
        setPhase('dashboard')
      }
    })
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_,session) => setUser(session?.user||null))
    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() { await supabase.auth.signOut(); setUser(null); setPhase('landing') }

  if (!authChecked) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:C.bg,fontFamily:"'DM Sans',sans-serif"}}>
      <Loader2 size={32} style={{color:C.blue,animation:'spin 1s linear infinite'}}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  return (
    <div style={{fontFamily:"'DM Sans',sans-serif"}}>
      {phase==='landing' && (
        <LandingPage onLogin={()=>setPhase('auth-only')}/>
      )}
      {phase==='auth-only' && (
        <AuthScreen onAuth={async (u,isNew)=>{
          setUser(u)
          if (isNew) { setPhase('onboarding-intro'); return }
          const {data} = await supabase.from('betriebe').select('id').eq('user_id',u.id).limit(1)
          setPhase(data?.length ? 'dashboard' : 'onboarding-intro')
        }} onBack={()=>setPhase('landing')} defaultTab="login"/>
      )}
      {phase==='auth-then-onboarding' && (
        <AuthScreen onAuth={u=>{setUser(u);setPhase('onboarding-intro')}} onBack={()=>setPhase('landing')} defaultTab="signup"/>
      )}
      {phase==='onboarding-intro' && user && (
        <OnboardingIntro
          user={user}
          onSelectChat={()=>setPhase('onboarding-chat')}
          onSelectForm={()=>setPhase('onboarding-form')}
          onSkip={()=>setPhase('onboarding-chat')}
        />
      )}
      {phase==='onboarding-chat' && user && (
        <ChatPhase user={user} onDashboard={()=>setPhase('dashboard')}/>
      )}
      {phase==='onboarding-form' && user && (
        <OnboardingForm onFinish={()=>setPhase('onboarding-processing')}/>
      )}
      {phase==='onboarding-processing' && (
        <ProcessingScreen onComplete={()=>setPhase('dashboard')}/>
      )}
      {phase==='dashboard' && user && (
        <AppShell user={user} onLogout={handleLogout} onReset={()=>setPhase('landing')}/>
      )}
    </div>
  )
}
