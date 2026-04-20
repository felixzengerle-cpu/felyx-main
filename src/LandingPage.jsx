import { useState, useEffect, useRef } from 'react'
import './LandingPage.css'

const translations = {
  de: {
    nav_problem: 'Problem', nav_solution: 'Lösung', nav_modules: 'Module',
    nav_about: 'Über uns', nav_cta: 'Demo anfragen',
    nav_login: 'Anmelden', nav_signup: 'Registrieren',
    hero_label: '⚡ ERP für Handwerksbetriebe',
    hero_h1: 'Dein Betrieb.<br>Dein System.<br>In <em>Minuten.</em>',
    hero_p: 'Grundstein AI baut dir ein ERP-System, das zu deinem Handwerksbetrieb passt. Kein IT-Team. Keine Berater. Einfach beschreiben, was du brauchst.',
    hero_btn_primary: 'Demo anfragen →', hero_btn_secondary: "So funktioniert's",
    hero_trust_1: 'Kein IT-Team nötig', hero_trust_2: 'Setup in Minuten', hero_trust_3: 'Kostenlose Demo',
    hero_step1_title: 'Betrieb beschrieben', hero_step1_sub: 'Elektrobetrieb · 8 Mitarbeiter',
    hero_step2_title: 'Module konfiguriert', hero_step2_sub: 'Aufträge · Planung · Rechnungen',
    hero_step3_title: 'Dashboard wird erstellt...', hero_step3_sub: 'Noch ~90 Sekunden',
    hero_stat1_label: 'Setup-Zeit', hero_stat2_label: 'Berater-Kosten', hero_stat3_label: 'Zugeschnitten',
    problem_label: 'Das Problem', problem_title: 'Warum kleine Betriebe<br>heute kämpfen',
    problem_subtitle: '70% aller Handwerksbetriebe arbeiten noch mit Excel und Papier. Es gibt keine Lösung, die wirklich zu ihnen passt.',
    prob1_title: 'Zettelwirtschaft überall', prob1_desc: 'Excel, WhatsApp, Papier, Telefon. Wichtige Infos sind überall verstreut und nirgendwo vollständig.',
    prob2_title: 'ERP? Zu teuer, zu kompliziert.', prob2_desc: 'Klassische Systeme kosten tausende Euro, brauchen Monate und passen trotzdem nicht zu deinem Betrieb.',
    prob3_title: 'Der Chef als Zentrale', prob3_desc: 'Alles läuft über den Inhaber. Termine, Aufträge, Rechnungen — das kostet 5 bis 10 Stunden pro Woche.',
    sol_label: 'Unsere Lösung', sol_title: 'Dein ERP, gebaut durch<br>ein Gespräch',
    sol_p: 'Beschreib deinen Betrieb in eigenen Worten. Grundstein AI versteht deine Abläufe und erstellt dir ein System, das sofort funktioniert.',
    sol_step1: 'Erzähl uns von deinem Betrieb — Größe, Gewerke, Abläufe',
    sol_step2: 'Unsere AI konfiguriert dein System automatisch',
    sol_step3: 'Dein ERP ist sofort einsatzbereit — keine Schulung nötig',
    sol_chat_user: '"Wir sind ein Elektrobetrieb mit 8 Mitarbeitern, 2 Teams im Außendienst. Wir brauchen Auftragsplanung, Zeiterfassung und Rechnungen."',
    sol_chat_ai: 'Verstanden! Ich erstelle dir ein System mit Auftragsmanagement, Teamplanung, mobiler Zeiterfassung und automatischer Rechnungserstellung mit DATEV-Export. Dein Dashboard ist in 2 Minuten bereit.',
    mod_label: 'Unsere Module', mod_title: 'Fünf Module. Ein System.<br>Alles verbunden.',
    mod_subtitle: 'Vom ersten Kundenanruf bis zur bezahlten Rechnung — alles in einem System, das sich deinem Betrieb anpasst.',
    mod1_title: 'Aufträge, Kunden & Angebote', mod1_desc: 'Kundendaten, Angebotserstellung und Auftragsverwaltung an einem Ort. Vom ersten Kontakt bis zum abgeschlossenen Projekt.',
    mod2_title: 'Teamplanung & Einsätze', mod2_desc: 'Wer arbeitet wo und wann? Kalenderansicht, Drag-and-Drop-Planung und automatische Benachrichtigungen bei Änderungen.',
    mod3_title: 'Zeiterfassung & Baustellenberichte', mod3_desc: 'Stunden, Material und Fortschritt direkt vom Handy erfassen. Die Brücke zwischen Baustelle und Büro.',
    mod4_title: 'Rechnungen & DATEV-Export', mod4_desc: 'Rechnungen automatisch aus erfassten Stunden und Material erstellen. Direkt exportierbar an deinen Steuerberater.',
    mod5_title: 'Dashboard & Überblick', mod5_desc: 'Morgens öffnen, sofort wissen wo alles steht. Aufträge, Umsatz, Team und offene Aufgaben auf einen Blick.',
    soldet_label: 'Unsere Module', soldet_title: 'Fünf Module. Ein System.',
    soldet_subtitle: 'Jedes Modul deckt eine echte Alltagsaufgabe ab — vom ersten Kundenanruf bis zur bezahlten Rechnung.',
    m1d_num: 'Modul 1', m1d_title: 'Aufträge, Kunden & Angebote',
    m1d_tagline: '„Vom ersten Kontakt bis zum unterschriebenen Auftrag."',
    m1d_desc: 'Hier fängt alles an. Wenn ein Kunde anruft, legst du den Auftrag direkt hier an — Umfang, Ort, Preis, Team. Jedes Angebot, jedes Dokument, jeder Statuswechsel ist an einem Ort. Kein Suchen in E-Mails oder Ordnern mehr. Deine gesamte Auftragspipeline — von der Anfrage bis zur Rechnung — auf einen Blick.',
    m1d_b1: 'Kundenstamm mit Kontaktdaten und vollständiger Auftragshistorie',
    m1d_b2: 'Angebotserstellung mit Vorlagen, Positionen und PDF-Export',
    m1d_b3: 'Auftragspipeline: Anfrage → Angebot → Geplant → In Arbeit → Abgeschlossen → Abgerechnet → Bezahlt',
    m1d_b4: 'Dokumentenablage pro Auftrag: Fotos, Pläne, Genehmigungen, Protokolle',
    m1d_b5: 'Auftragsanlage mit Umfang, Ort, Kalkulation und zugewiesenem Team', m1d_badge: 'Inhaber · Büro',
    m2d_num: 'Modul 2', m2d_title: 'Teamplanung & Einsätze',
    m2d_tagline: '„Wer arbeitet wo, wann — endlich klar."',
    m2d_desc: 'Schluss mit mentalen Kalendern und WhatsApp-Koordination. Die ganze Woche deines Teams ist auf einem Bildschirm sichtbar. Auftrag per Drag-and-Drop zuweisen — der Mitarbeiter wird sofort benachrichtigt. Krankheitsfall? Das System markiert jeden betroffenen Auftrag, damit nichts durchrutscht.',
    m2d_b1: 'Wochen- und Tagesansicht pro Team oder Mitarbeiter',
    m2d_b2: 'Auftragszuweisung per Drag-and-Drop oder natürlicher Sprache',
    m2d_b3: 'Abwesenheitsverwaltung: Urlaub, Krankmeldungen, Verfügbarkeit',
    m2d_b4: 'Automatische Push-Benachrichtigungen bei Planänderungen',
    m2d_b5: 'Konflikterkennung bei Doppelbelegungen oder nicht verfügbaren Mitarbeitern', m2d_badge: 'Inhaber · Büro',
    m3d_num: 'Modul 3', m3d_title: 'Zeiterfassung & Baustellenberichte',
    m3d_tagline: '„Was auf der Baustelle passiert ist — in Sekunden erfasst."',
    m3d_desc: 'Die Brücke zwischen deinem Außendienst und dem Büro. Monteure erfassen Stunden, Material und Notizen direkt vom Handy auf der Baustelle. Wenn ein Auftrag erledigt ist, weiß das Büro es sofort — kein Anrufen mehr, kein Warten auf Stundenzettel in Papierform.',
    m3d_b1: 'Mobile Zeiterfassung pro Auftrag und Mitarbeiter',
    m3d_b2: 'Start/Stopp-Timer oder manuelle Stundeneingabe',
    m3d_b3: 'Notizen, Fotos und Fertigmeldungen vor Ort',
    m3d_b4: 'Materialerfassung pro Auftrag (Art, Menge, Quelle)',
    m3d_b5: 'Echtzeit-Statusupdates für das Büro', m3d_badge: 'Monteure · Kolonnenführer',
    m4d_num: 'Modul 4', m4d_title: 'Rechnungen & Abrechnung',
    m4d_tagline: '„Geleistete Arbeit wird schneller zu Geld."',
    m4d_desc: 'Hier amortisiert sich das System. Erfasste Stunden und Material fließen direkt in eine professionelle Rechnung — kein Abtippen, keine vergessenen Positionen. DATEV-Export per Klick, damit dein Steuerberater zufrieden ist. Für öffentliche Auftraggeber ist XRechnung bereits integriert.',
    m4d_b1: 'Rechnungen automatisch aus Zeiten und Material erstellen',
    m4d_b2: 'Anpassbare Rechnungsvorlagen mit deinem Firmenlogo',
    m4d_b3: 'Rechnungsstatus: Entwurf → Versendet → Bezahlt → Überfällig',
    m4d_b4: 'DATEV-Export für die reibungslose Übergabe an den Steuerberater',
    m4d_b5: 'XRechnung-Format für öffentliche Auftraggeber', m4d_badge: 'Büro · Inhaber',
    m5d_num: 'Modul 5', m5d_title: 'Dashboard & Überblick',
    m5d_tagline: '„Morgens öffnen, sofort wissen wo alles steht."',
    m5d_desc: 'Die Belohnung für die Nutzung der anderen vier Module. Ein Bildschirm mit vollständiger Betriebsübersicht — welche Aufträge laufen, wer verfügbar ist, was überfällig ist und wie viel Umsatz in der Pipeline steckt. Keine Tabellen. Kein Raten. Nur Klarheit.',
    m5d_b1: 'Auftragsübersicht: offen, in Arbeit, abgeschlossen, überfällig',
    m5d_b2: 'Umsatzübersicht: abgerechnet, bezahlt, ausstehend',
    m5d_b3: 'Teamauslastung: wer ist beschäftigt, wer hat diese Woche Kapazität',
    m5d_b4: 'Hinweise und To-dos: überfällige Rechnungen, fehlende Stundeneinträge',
    m5d_b5: 'Wochenübersicht mit den wichtigsten Betriebskennzahlen', m5d_badge: 'Inhaber',
    comms_title: 'Integrierte Kommunikation — Schluss mit WhatsApp-Chaos',
    comms_desc: "Jedes Modul enthält auftragsbezogene Kommentare, Push-Benachrichtigungen und einen Aktivitäts-Feed. Dein Team bleibt synchron — ohne verstreute Nachrichten, verpasste Anrufe oder \u201eHab's nicht gesehen\u201c-Ausreden.",
    comms_tag1: 'Auftragskommentare', comms_tag2: 'Push-Benachrichtigungen', comms_tag3: 'Aktivitäts-Feed',
    stats_label: 'Validiert', stats_title: 'Was wir von echten Betrieben gelernt haben',
    stat1_label: 'Interviews mit Handwerksbetrieben', stat2_label: 'arbeiten noch mit Excel und Papier',
    stat3_label: 'Admin-Aufwand pro Woche beim Inhaber',
    about_label: 'Über uns', about_title: 'Wer steckt hinter Grundstein?',
    about_text: 'Fünf Studenten der Nova SBE mit einem gemeinsamen Ziel: Handwerksbetrieben ein Werkzeug zu geben, das wirklich zu ihnen passt. Einfach, bezahlbar und sofort einsatzbereit. Entstanden aus echten Gesprächen mit echten Betrieben.',
    founder_label: 'Founder Story',
    founder_quote: '„Die meisten Handwerker scheitern nicht an der Technik auf der Baustelle. Sie scheitern am Papierkram danach."',
    founder_meta: 'Jonathan Sperl · Co-Founder & Industry Lead · 7 min Lesezeit', founder_cta: 'Interview lesen →',
    cta_label: 'Loslegen', cta_title: 'Bereit, Excel hinter dir<br>zu lassen?',
    cta_subtitle: 'Sieh selbst, wie einfach ERP sein kann. Fordere jetzt eine Demo an.',
    cta_btn: 'Jetzt Demo anfragen →',
    contact_label: 'Kontakt', contact_title: 'Lass uns sprechen',
    contact_subtitle: 'Ob Demo, Fragen oder Feedback — wir freuen uns auf deine Nachricht.',
    form_name_label: 'Name', form_name_ph: 'Max Mustermann',
    form_email_label: 'E-Mail', form_email_ph: 'max@firma.de',
    form_company_label: 'Firmenname', form_company_ph: 'Mustermann Elektro GmbH',
    form_size_label: 'Anzahl Mitarbeiter',
    form_size_opt0: 'Bitte wählen', form_size_opt1: '1–5 Mitarbeiter',
    form_size_opt2: '6–10 Mitarbeiter', form_size_opt3: '11–15 Mitarbeiter', form_size_opt4: 'Mehr als 15',
    form_msg_label: 'Nachricht', form_msg_ph: 'Erzähl uns kurz von deinem Betrieb und was dich interessiert...',
    form_submit: 'Absenden →',
    contact_info_title: 'Oder direkt erreichen',
    contact_info_p: 'Wir antworten in der Regel innerhalb von 24 Stunden. Du kannst uns auch direkt über LinkedIn kontaktieren.',
    footer_text: '© 2026 Grundstein AI — A <a href="https://www2.novasbe.unl.pt/" target="_blank">Nova SBE</a> Applied Entrepreneurship Project',
  },
  en: {
    nav_problem: 'Problem', nav_solution: 'Solution', nav_modules: 'Modules',
    nav_about: 'About', nav_cta: 'Request Demo',
    nav_login: 'Log in', nav_signup: 'Sign up',
    hero_label: '⚡ ERP for Trade Businesses',
    hero_h1: 'Your Business.<br>Your System.<br>In <em>Minutes.</em>',
    hero_p: 'Grundstein AI builds you an ERP system tailored to your trade business. No IT team. No consultants. Just describe what you need.',
    hero_btn_primary: 'Request Demo →', hero_btn_secondary: 'How it works',
    hero_trust_1: 'No IT team needed', hero_trust_2: 'Setup in minutes', hero_trust_3: 'Free demo',
    hero_step1_title: 'Business described', hero_step1_sub: 'Electrical contractor · 8 employees',
    hero_step2_title: 'Modules configured', hero_step2_sub: 'Jobs · Planning · Invoices',
    hero_step3_title: 'Dashboard being created...', hero_step3_sub: '~90 seconds remaining',
    hero_stat1_label: 'Setup time', hero_stat2_label: 'Consultant costs', hero_stat3_label: 'Tailored',
    problem_label: 'The Problem', problem_title: 'Why small businesses<br>struggle today',
    problem_subtitle: '70% of all trade businesses still work with Excel and paper. There is no solution that truly fits them.',
    prob1_title: 'Paperwork everywhere', prob1_desc: "Excel, WhatsApp, paper, phone. Important info is scattered everywhere and never complete in one place.",
    prob2_title: 'ERP? Too expensive, too complex.', prob2_desc: "Traditional systems cost thousands of euros, take months to set up, and still don't fit your business.",
    prob3_title: 'The boss as the bottleneck', prob3_desc: 'Everything runs through the owner. Scheduling, jobs, invoices — that costs 5 to 10 hours every week.',
    sol_label: 'Our Solution', sol_title: 'Your ERP, built through<br>a conversation',
    sol_p: 'Describe your business in your own words. Grundstein AI understands your workflows and creates a system that works immediately.',
    sol_step1: 'Tell us about your business — size, trade, workflows',
    sol_step2: 'Our AI configures your system automatically',
    sol_step3: 'Your ERP is ready to use instantly — no training needed',
    sol_chat_user: '"We\'re an electrical contractor with 8 employees, 2 field teams. We need job scheduling, time tracking and invoicing."',
    sol_chat_ai: "Got it! I'll create a system with job management, team scheduling, mobile time tracking and automatic invoice generation with DATEV export. Your dashboard will be ready in 2 minutes.",
    mod_label: 'Our Modules', mod_title: 'Five Modules. One System.<br>All connected.',
    mod_subtitle: 'From the first customer call to the paid invoice — everything in one system that adapts to your business.',
    mod1_title: 'Jobs, Clients & Quotes', mod1_desc: 'Customer data, quote creation and job management in one place. From first contact to completed project.',
    mod2_title: 'Team Scheduling & Assignments', mod2_desc: 'Who works where and when? Calendar view, drag-and-drop scheduling and automatic notifications for changes.',
    mod3_title: 'Time Tracking & Site Reports', mod3_desc: 'Capture hours, materials and progress directly from your phone. The bridge between the job site and the office.',
    mod4_title: 'Invoices & DATEV Export', mod4_desc: 'Automatically generate invoices from tracked hours and materials. Export directly to your accountant.',
    mod5_title: 'Dashboard & Overview', mod5_desc: 'Open in the morning, instantly know where everything stands. Jobs, revenue, team and open tasks at a glance.',
    soldet_label: 'Our Modules', soldet_title: 'Five Modules. One System.',
    soldet_subtitle: 'Each module covers a real daily task — from the first customer call to the paid invoice.',
    m1d_num: 'Module 1', m1d_title: 'Jobs, Clients & Quotes',
    m1d_tagline: '"From first contact to signed contract."',
    m1d_desc: "This is where everything starts. When a client calls, you create the job right here — scope, location, price, team. Every quote, every document, every status change in one place. No more searching through emails or folders. Your entire job pipeline — from enquiry to invoice — at a glance.",
    m1d_b1: 'Client database with contact details and full job history',
    m1d_b2: 'Quote creation with templates, line items and PDF export',
    m1d_b3: 'Job pipeline: Enquiry → Quote → Planned → In Progress → Completed → Invoiced → Paid',
    m1d_b4: 'Document storage per job: photos, plans, permits, reports',
    m1d_b5: 'Job creation with scope, location, costing and assigned team', m1d_badge: 'Owner · Office',
    m2d_num: 'Module 2', m2d_title: 'Team Scheduling & Assignments',
    m2d_tagline: '"Who works where, when — finally clear."',
    m2d_desc: "No more mental calendars and WhatsApp coordination. Your entire team's week is visible on one screen. Assign jobs by drag-and-drop — the employee is notified instantly. Someone calls in sick? The system flags every affected job so nothing slips through.",
    m2d_b1: 'Weekly and daily view per team or employee',
    m2d_b2: 'Job assignment via drag-and-drop or natural language',
    m2d_b3: 'Absence management: holidays, sick leave, availability',
    m2d_b4: 'Automatic push notifications for schedule changes',
    m2d_b5: 'Conflict detection for double bookings or unavailable staff', m2d_badge: 'Owner · Office',
    m3d_num: 'Module 3', m3d_title: 'Time Tracking & Site Reports',
    m3d_tagline: '"What happened on site — captured in seconds."',
    m3d_desc: 'The bridge between your field team and the office. Workers log hours, materials and notes directly from their phone on site. When a job is done, the office knows immediately — no more phone calls, no waiting for paper timesheets.',
    m3d_b1: 'Mobile time tracking per job and employee',
    m3d_b2: 'Start/stop timer or manual time entry',
    m3d_b3: 'Notes, photos and completion reports on-site',
    m3d_b4: 'Material tracking per job (type, quantity, source)',
    m3d_b5: 'Real-time status updates for the office', m3d_badge: 'Technicians · Team Leads',
    m4d_num: 'Module 4', m4d_title: 'Invoices & Billing',
    m4d_tagline: '"Work done turns into money faster."',
    m4d_desc: 'This is where the system pays for itself. Tracked hours and materials flow directly into a professional invoice — no retyping, no forgotten items. DATEV export in one click to keep your accountant happy. XRechnung format for public sector clients is already built in.',
    m4d_b1: 'Automatically create invoices from time and materials',
    m4d_b2: 'Customisable invoice templates with your company logo',
    m4d_b3: 'Invoice status: Draft → Sent → Paid → Overdue',
    m4d_b4: 'DATEV export for seamless handover to your accountant',
    m4d_b5: 'XRechnung format for public sector clients', m4d_badge: 'Office · Owner',
    m5d_num: 'Module 5', m5d_title: 'Dashboard & Overview',
    m5d_tagline: '"Open in the morning, instantly know where everything stands."',
    m5d_desc: 'The reward for using the other four modules. One screen with a complete business overview — which jobs are running, who is available, what is overdue and how much revenue is in the pipeline. No spreadsheets. No guessing. Just clarity.',
    m5d_b1: 'Job overview: open, in progress, completed, overdue',
    m5d_b2: 'Revenue overview: invoiced, paid, outstanding',
    m5d_b3: 'Team utilisation: who is busy, who has capacity this week',
    m5d_b4: 'Alerts and to-dos: overdue invoices, missing time entries',
    m5d_b5: 'Weekly summary with key business metrics', m5d_badge: 'Owner',
    comms_title: 'Integrated Communication — End the WhatsApp chaos',
    comms_desc: "Every module includes job-linked comments, push notifications and an activity feed. Your team stays in sync — no scattered messages, missed calls or \"didn't see it\" excuses.",
    comms_tag1: 'Job Comments', comms_tag2: 'Push Notifications', comms_tag3: 'Activity Feed',
    stats_label: 'Validated', stats_title: 'What we learned from real businesses',
    stat1_label: 'interviews with trade businesses', stat2_label: 'still work with Excel and paper',
    stat3_label: 'admin hours per week for the owner',
    about_label: 'About Us', about_title: 'Who is behind Grundstein?',
    about_text: 'Five students from Nova SBE with a shared goal: giving trade businesses a tool that truly fits them. Simple, affordable and ready to use immediately. Built from real conversations with real businesses.',
    founder_label: 'Founder Story',
    founder_quote: '"Most tradespeople don\'t fail because of the technical work on site. They fail because of the paperwork afterwards."',
    founder_meta: 'Jonathan Sperl · Co-Founder & Industry Lead · 7 min read', founder_cta: 'Read interview →',
    cta_label: 'Get started', cta_title: 'Ready to leave Excel<br>behind?',
    cta_subtitle: 'See for yourself how simple ERP can be. Request a demo now.',
    cta_btn: 'Request demo now →',
    contact_label: 'Contact', contact_title: "Let's talk",
    contact_subtitle: 'Whether demo, questions or feedback — we look forward to hearing from you.',
    form_name_label: 'Name', form_name_ph: 'John Smith',
    form_email_label: 'Email', form_email_ph: 'john@company.com',
    form_company_label: 'Company name', form_company_ph: 'Smith Electrical Ltd',
    form_size_label: 'Number of employees',
    form_size_opt0: 'Please select', form_size_opt1: '1–5 employees',
    form_size_opt2: '6–10 employees', form_size_opt3: '11–15 employees', form_size_opt4: 'More than 15',
    form_msg_label: 'Message', form_msg_ph: "Tell us briefly about your business and what you're interested in...",
    form_submit: 'Send →',
    contact_info_title: 'Or reach us directly',
    contact_info_p: 'We usually respond within 24 hours. You can also contact us directly via LinkedIn.',
    footer_text: '© 2026 Grundstein AI — A <a href="https://www2.novasbe.unl.pt/" target="_blank">Nova SBE</a> Applied Entrepreneurship Project',
  }
}

export default function LandingPage({ onLogin }) {
  const [currentPage, setCurrentPage] = useState('home')
  const [lang, setLang] = useState('de')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [formSubmitted, setFormSubmitted] = useState(false)
  const containerRef = useRef(null)

  const t = translations[lang]

  function showContactPage() {
    setCurrentPage('contact')
    setMobileNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function showHomePage() {
    setCurrentPage('home')
    setMobileNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    try {
      await fetch('https://jasper-graefe.app.n8n.cloud/webhook/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:      fd.get('name'),
          email:     fd.get('email'),
          company:   fd.get('company'),
          employees: fd.get('employees'),
          message:   fd.get('message'),
        }),
      })
    } catch (_) {}
    setFormSubmitted(true)
  }

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible')
      }),
      { threshold: 0.1 }
    )
    el.querySelectorAll('.fade-in').forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [currentPage])

  return (
    <div className="landing-root" ref={containerRef}>

      {/* NAV */}
      <nav>
        <a href="#" className="nav-logo" onClick={(e) => { e.preventDefault(); showHomePage() }}>
          <img src="/images/logo_white.png" alt="Grundstein AI" />
        </a>
        <div className="nav-right">
          <ul className={`nav-links${mobileNavOpen ? ' open' : ''}`}>
            <li><a href="#problem" onClick={() => setCurrentPage('home')}>{t.nav_problem}</a></li>
            <li><a href="#solution" onClick={() => setCurrentPage('home')}>{t.nav_solution}</a></li>
            <li><a href="#solutions" onClick={() => setCurrentPage('home')}>{t.nav_modules}</a></li>
            <li><a href="#about" onClick={() => setCurrentPage('home')}>{t.nav_about}</a></li>
            <li><a href="#" className="nav-cta" onClick={(e) => { e.preventDefault(); showContactPage() }}>{t.nav_cta}</a></li>
          </ul>
          <button className="nav-login" onClick={onLogin}>{t.nav_login}</button>
          <button className="lang-switcher" onClick={() => setLang(lang === 'de' ? 'en' : 'de')}>
            {lang === 'de' ? 'EN' : 'DE'}
          </button>
        </div>
        <button className="mobile-toggle" onClick={() => setMobileNavOpen(!mobileNavOpen)}>☰</button>
      </nav>

      {/* PAGE: HOME */}
      {currentPage === 'home' && (
        <div id="page-home">

          {/* HERO */}
          <section className="hero" id="hero">
            <div className="container hero-content">
              <div className="hero-text">
                <div className="hero-label">{t.hero_label}</div>
                <h1 dangerouslySetInnerHTML={{ __html: t.hero_h1 }} />
                <p>{t.hero_p}</p>
                <div className="hero-buttons">
                  <a href="#" className="btn-primary" onClick={(e) => { e.preventDefault(); showContactPage() }}>{t.hero_btn_primary}</a>
                  <a href="#solution" className="btn-secondary">{t.hero_btn_secondary}</a>
                </div>
                <div className="hero-trust">
                  <span>{t.hero_trust_1}</span>
                  <span>{t.hero_trust_2}</span>
                  <span>{t.hero_trust_3}</span>
                </div>
              </div>
              <div className="hero-visual">
                <div className="hero-card">
                  <div className="hero-card-header">
                    <div className="hero-card-dot red"></div>
                    <div className="hero-card-dot yellow"></div>
                    <div className="hero-card-dot green"></div>
                    <span>grundstein-ai · setup</span>
                  </div>
                  <div className="hero-card-body">
                    <div className="setup-step">
                      <div className="step-check">✓</div>
                      <div>
                        <div className="step-title">{t.hero_step1_title}</div>
                        <div className="step-sub">{t.hero_step1_sub}</div>
                      </div>
                    </div>
                    <div className="setup-step">
                      <div className="step-check">✓</div>
                      <div>
                        <div className="step-title">{t.hero_step2_title}</div>
                        <div className="step-sub">{t.hero_step2_sub}</div>
                      </div>
                    </div>
                    <div className="setup-step active">
                      <div className="step-check">↻</div>
                      <div>
                        <div className="step-title">{t.hero_step3_title}</div>
                        <div className="step-sub">{t.hero_step3_sub}</div>
                      </div>
                    </div>
                  </div>
                  <div className="hero-card-stats">
                    <div className="hero-stat">
                      <div className="hero-stat-num">&lt; 2min</div>
                      <div className="hero-stat-label">{t.hero_stat1_label}</div>
                    </div>
                    <div className="hero-stat">
                      <div className="hero-stat-num">0€</div>
                      <div className="hero-stat-label">{t.hero_stat2_label}</div>
                    </div>
                    <div className="hero-stat">
                      <div className="hero-stat-num">100%</div>
                      <div className="hero-stat-label">{t.hero_stat3_label}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* PROBLEM */}
          <section className="problem" id="problem">
            <div className="container">
              <div className="section-label">{t.problem_label}</div>
              <h2 className="section-title" dangerouslySetInnerHTML={{ __html: t.problem_title }} />
              <p className="section-subtitle">{t.problem_subtitle}</p>
              <div className="problem-grid">
                <div className="problem-card fade-in">
                  <div className="problem-icon">📋</div>
                  <h3>{t.prob1_title}</h3>
                  <p>{t.prob1_desc}</p>
                </div>
                <div className="problem-card fade-in">
                  <div className="problem-icon">🚫</div>
                  <h3>{t.prob2_title}</h3>
                  <p>{t.prob2_desc}</p>
                </div>
                <div className="problem-card fade-in">
                  <div className="problem-icon">🧠</div>
                  <h3>{t.prob3_title}</h3>
                  <p>{t.prob3_desc}</p>
                </div>
              </div>
            </div>
          </section>

          {/* SOLUTION */}
          <section className="solution" id="solution">
            <div className="container">
              <div className="section-label">{t.sol_label}</div>
              <h2 className="section-title" dangerouslySetInnerHTML={{ __html: t.sol_title }} />
              <div className="solution-content">
                <div className="solution-text">
                  <p>{t.sol_p}</p>
                  <ul className="solution-steps">
                    <li><span className="step-num">01</span> <span>{t.sol_step1}</span></li>
                    <li><span className="step-num">02</span> <span>{t.sol_step2}</span></li>
                    <li><span className="step-num">03</span> <span>{t.sol_step3}</span></li>
                  </ul>
                </div>
                <div className="solution-visual">
                  <div className="mock-chat">
                    <div className="mock-msg user">{t.sol_chat_user}</div>
                    <div className="mock-msg ai">
                      <div className="msg-label">Grundstein AI</div>
                      <span>{t.sol_chat_ai}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* MODULES */}
          <section className="modules" id="modules">
            <div className="container">
              <div className="section-label">{t.mod_label}</div>
              <h2 className="section-title" dangerouslySetInnerHTML={{ __html: t.mod_title }} />
              <p className="section-subtitle">{t.mod_subtitle}</p>
              <div className="modules-grid">
                <div className="module-card fade-in">
                  <div className="module-num">MODUL 01</div>
                  <div className="module-icon">📑</div>
                  <h3>{t.mod1_title}</h3>
                  <p>{t.mod1_desc}</p>
                </div>
                <div className="module-card fade-in">
                  <div className="module-num">MODUL 02</div>
                  <div className="module-icon">📅</div>
                  <h3>{t.mod2_title}</h3>
                  <p>{t.mod2_desc}</p>
                </div>
                <div className="module-card fade-in">
                  <div className="module-num">MODUL 03</div>
                  <div className="module-icon">⏱️</div>
                  <h3>{t.mod3_title}</h3>
                  <p>{t.mod3_desc}</p>
                </div>
              </div>
              <div className="modules-bottom-row">
                <div className="module-card fade-in">
                  <div className="module-num">MODUL 04</div>
                  <div className="module-icon">🧾</div>
                  <h3>{t.mod4_title}</h3>
                  <p>{t.mod4_desc}</p>
                </div>
                <div className="module-card fade-in">
                  <div className="module-num">MODUL 05</div>
                  <div className="module-icon">📊</div>
                  <h3>{t.mod5_title}</h3>
                  <p>{t.mod5_desc}</p>
                </div>
              </div>
            </div>
          </section>

          {/* SOLUTIONS DETAIL */}
          <section className="solutions-section" id="solutions">
            <div className="container">
              <div className="solutions-header">
                <div className="section-label">{t.soldet_label}</div>
                <h2 className="section-title">{t.soldet_title}</h2>
                <p className="section-subtitle">{t.soldet_subtitle}</p>
              </div>

              <article className="module-detail fade-in">
                <div className="module-img-placeholder">
                  <img src="/images/module1_picture.png" alt="Modul 1" />
                </div>
                <div className="module-detail-text">
                  <div className="module-detail-num">{t.m1d_num}</div>
                  <h3 className="module-detail-title">{t.m1d_title}</h3>
                  <p className="module-detail-tagline">{t.m1d_tagline}</p>
                  <p className="module-detail-desc">{t.m1d_desc}</p>
                  <ul className="module-bullets">
                    <li>{t.m1d_b1}</li>
                    <li>{t.m1d_b2}</li>
                    <li>{t.m1d_b3}</li>
                    <li>{t.m1d_b4}</li>
                    <li>{t.m1d_b5}</li>
                  </ul>
                  <div className="module-users-badge">{t.m1d_badge}</div>
                </div>
              </article>

              <article className="module-detail reverse fade-in">
                <div className="module-img-placeholder">
                  <img src="/images/module2_picture.png" alt="Modul 2" />
                </div>
                <div className="module-detail-text">
                  <div className="module-detail-num">{t.m2d_num}</div>
                  <h3 className="module-detail-title">{t.m2d_title}</h3>
                  <p className="module-detail-tagline">{t.m2d_tagline}</p>
                  <p className="module-detail-desc">{t.m2d_desc}</p>
                  <ul className="module-bullets">
                    <li>{t.m2d_b1}</li>
                    <li>{t.m2d_b2}</li>
                    <li>{t.m2d_b3}</li>
                    <li>{t.m2d_b4}</li>
                    <li>{t.m2d_b5}</li>
                  </ul>
                  <div className="module-users-badge">{t.m2d_badge}</div>
                </div>
              </article>

              <article className="module-detail fade-in">
                <div className="module-img-placeholder">
                  <img src="/images/module3_picture.png" alt="Modul 3" />
                </div>
                <div className="module-detail-text">
                  <div className="module-detail-num">{t.m3d_num}</div>
                  <h3 className="module-detail-title">{t.m3d_title}</h3>
                  <p className="module-detail-tagline">{t.m3d_tagline}</p>
                  <p className="module-detail-desc">{t.m3d_desc}</p>
                  <ul className="module-bullets">
                    <li>{t.m3d_b1}</li>
                    <li>{t.m3d_b2}</li>
                    <li>{t.m3d_b3}</li>
                    <li>{t.m3d_b4}</li>
                    <li>{t.m3d_b5}</li>
                  </ul>
                  <div className="module-users-badge">{t.m3d_badge}</div>
                </div>
              </article>

              <article className="module-detail reverse fade-in">
                <div className="module-img-placeholder">
                  <img src="/images/module4_picture.png" alt="Modul 4" />
                </div>
                <div className="module-detail-text">
                  <div className="module-detail-num">{t.m4d_num}</div>
                  <h3 className="module-detail-title">{t.m4d_title}</h3>
                  <p className="module-detail-tagline">{t.m4d_tagline}</p>
                  <p className="module-detail-desc">{t.m4d_desc}</p>
                  <ul className="module-bullets">
                    <li>{t.m4d_b1}</li>
                    <li>{t.m4d_b2}</li>
                    <li>{t.m4d_b3}</li>
                    <li>{t.m4d_b4}</li>
                    <li>{t.m4d_b5}</li>
                  </ul>
                  <div className="module-users-badge">{t.m4d_badge}</div>
                </div>
              </article>

              <article className="module-detail fade-in">
                <div className="module-img-placeholder">
                  <img src="/images/module5_picture.png" alt="Modul 5" />
                </div>
                <div className="module-detail-text">
                  <div className="module-detail-num">{t.m5d_num}</div>
                  <h3 className="module-detail-title">{t.m5d_title}</h3>
                  <p className="module-detail-tagline">{t.m5d_tagline}</p>
                  <p className="module-detail-desc">{t.m5d_desc}</p>
                  <ul className="module-bullets">
                    <li>{t.m5d_b1}</li>
                    <li>{t.m5d_b2}</li>
                    <li>{t.m5d_b3}</li>
                    <li>{t.m5d_b4}</li>
                    <li>{t.m5d_b5}</li>
                  </ul>
                  <div className="module-users-badge">{t.m5d_badge}</div>
                </div>
              </article>

              <div className="solutions-comms fade-in">
                <div>
                  <div className="solutions-comms-title">{t.comms_title}</div>
                  <p className="solutions-comms-desc">{t.comms_desc}</p>
                </div>
                <div className="solutions-comms-tags">
                  <div className="comms-tag"><div className="comms-tag-icon">💬</div><span>{t.comms_tag1}</span></div>
                  <div className="comms-tag"><div className="comms-tag-icon">🔔</div><span>{t.comms_tag2}</span></div>
                  <div className="comms-tag"><div className="comms-tag-icon">📋</div><span>{t.comms_tag3}</span></div>
                </div>
              </div>
            </div>
          </section>

          {/* STATS */}
          <section className="stats" id="stats">
            <div className="container">
              <div className="section-label">{t.stats_label}</div>
              <h2 className="section-title">{t.stats_title}</h2>
              <div className="stats-grid">
                <div className="stat-card fade-in">
                  <div className="stat-number">12+</div>
                  <div className="stat-label">{t.stat1_label}</div>
                </div>
                <div className="stat-card fade-in">
                  <div className="stat-number">70%</div>
                  <div className="stat-label">{t.stat2_label}</div>
                </div>
                <div className="stat-card fade-in">
                  <div className="stat-number">5–10h</div>
                  <div className="stat-label">{t.stat3_label}</div>
                </div>
              </div>
            </div>
          </section>

          {/* ABOUT */}
          <section className="about" id="about">
            <div className="container">
              <div className="section-label">{t.about_label}</div>
              <h2 className="section-title">{t.about_title}</h2>
              <p className="about-text">{t.about_text}</p>
              <div className="team-grid">
                <div className="team-member fade-in">
                  <div className="team-avatar"><img src="/images/felix_picture.png" alt="Felix Zengerle" /></div>
                  <h4>Felix Zengerle</h4>
                  <div className="role">Sales</div>
                  <a href="https://www.linkedin.com/in/felix-zengerle-9b8294208/" target="_blank" rel="noreferrer">LinkedIn →</a>
                </div>
                <div className="team-member fade-in">
                  <div className="team-avatar"><img src="/images/jasper_picture.png" alt="Jasper Gräfe" /></div>
                  <h4>Jasper Gräfe</h4>
                  <div className="role">Product</div>
                  <a href="https://www.linkedin.com/in/jasper-graefe/" target="_blank" rel="noreferrer">LinkedIn →</a>
                </div>
                <div className="team-member fade-in">
                  <div className="team-avatar"><img src="/images/jonathand_picture.png" alt="Jonathan Daller" /></div>
                  <h4>Jonathan Daller</h4>
                  <div className="role">Market Research</div>
                  <a href="https://www.linkedin.com/in/jonathan-daller-aba171255/" target="_blank" rel="noreferrer">LinkedIn →</a>
                </div>
                <div className="team-member fade-in">
                  <div className="team-avatar"><img src="/images/jonathans_picture.png" alt="Jonathan Sperl" /></div>
                  <h4>Jonathan Sperl</h4>
                  <div className="role">Strategy</div>
                  <a href="https://www.linkedin.com/in/jonathan-sperl-012458244/" target="_blank" rel="noreferrer">LinkedIn →</a>
                </div>
                <div className="team-member fade-in">
                  <div className="team-avatar"><img src="/images/leon_picture.png" alt="Leon Kroll" /></div>
                  <h4>Leon Kroll</h4>
                  <div className="role">Marketing</div>
                  <a href="https://www.linkedin.com/in/leonkroll/" target="_blank" rel="noreferrer">LinkedIn →</a>
                </div>
              </div>

              <div className="founder-teaser fade-in">
                <div>
                  <div className="founder-teaser-label">{t.founder_label}</div>
                  <div className="founder-teaser-quote">{t.founder_quote}</div>
                  <div className="founder-teaser-meta">{t.founder_meta}</div>
                </div>
                <a href="/grundstein-ai-jonathan-sperl-interview.html" className="founder-teaser-cta" target="_blank" rel="noreferrer">{t.founder_cta}</a>
              </div>
            </div>
          </section>

          {/* FINAL CTA */}
          <section className="final-cta" id="cta">
            <div className="container" style={{ position: 'relative', zIndex: 1 }}>
              <div className="section-label">{t.cta_label}</div>
              <h2 className="section-title" dangerouslySetInnerHTML={{ __html: t.cta_title }} />
              <p className="section-subtitle" style={{ margin: '0 auto 2.5rem', textAlign: 'center' }}>{t.cta_subtitle}</p>
              <a href="#" className="btn-primary" onClick={(e) => { e.preventDefault(); showContactPage() }} style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>{t.cta_btn}</a>
            </div>
          </section>

        </div>
      )}

      {/* PAGE: CONTACT */}
      {currentPage === 'contact' && (
        <div id="page-contact">
          <section className="contact-page">
            <div className="container">
              <div className="section-label">{t.contact_label}</div>
              <h2 className="section-title">{t.contact_title}</h2>
              <p className="section-subtitle">{t.contact_subtitle}</p>
              <div className="contact-grid">
                {formSubmitted ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '1.5rem', textAlign: 'center' }}>
                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--emerald-glow)', border: '2px solid var(--emerald)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem' }}>✓</div>
                    <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--white)', margin: 0 }}>Anfrage gesendet!</h3>
                    <p style={{ color: 'var(--slate-light)', fontSize: '1rem', lineHeight: 1.7, maxWidth: '380px', margin: 0 }}>
                      Vielen Dank — wir melden uns in Kürze bei dir. Du solltest gleich eine Bestätigungsmail erhalten.
                    </p>
                  </div>
                ) : (
                <form className="contact-form" onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label htmlFor="name">{t.form_name_label}</label>
                    <input type="text" id="name" name="name" placeholder={t.form_name_ph} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="email">{t.form_email_label}</label>
                    <input type="email" id="email" name="email" placeholder={t.form_email_ph} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="company">{t.form_company_label}</label>
                    <input type="text" id="company" name="company" placeholder={t.form_company_ph} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="size">{t.form_size_label}</label>
                    <select id="size" name="employees">
                      <option value="">{t.form_size_opt0}</option>
                      <option value="1-5">{t.form_size_opt1}</option>
                      <option value="6-10">{t.form_size_opt2}</option>
                      <option value="11-15">{t.form_size_opt3}</option>
                      <option value="15+">{t.form_size_opt4}</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="message">{t.form_msg_label}</label>
                    <textarea id="message" name="message" placeholder={t.form_msg_ph}></textarea>
                  </div>
                  <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    {t.form_submit}
                  </button>
                </form>
                )}
                <div className="contact-info">
                  <h3>{t.contact_info_title}</h3>
                  <p>{t.contact_info_p}</p>
                  <ul className="contact-links">
                    <li><a href="https://www.linkedin.com/in/felix-zengerle-9b8294208/" target="_blank" rel="noreferrer">→ Felix Zengerle</a></li>
                    <li><a href="https://www.linkedin.com/in/jasper-graefe/" target="_blank" rel="noreferrer">→ Jasper Gräfe</a></li>
                    <li><a href="https://www.linkedin.com/in/jonathan-daller-aba171255/" target="_blank" rel="noreferrer">→ Jonathan Daller</a></li>
                    <li><a href="https://www.linkedin.com/in/jonathan-sperl-012458244/" target="_blank" rel="noreferrer">→ Jonathan Sperl</a></li>
                    <li><a href="https://www.linkedin.com/in/leonkroll/" target="_blank" rel="noreferrer">→ Leon Kroll</a></li>
                  </ul>
                  <div style={{ marginTop: '2.5rem', padding: '1.5rem', background: 'var(--navy-card)', border: '1px solid rgba(100,116,139,0.15)', borderRadius: '12px' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--slate-light)', margin: 0 }}>
                      <strong style={{ color: 'var(--white)' }}>📍 Nova SBE</strong><br />
                      Applied Entrepreneurship Project 2026<br />
                      Gruppe 3
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* FOOTER */}
      <footer>
        <p dangerouslySetInnerHTML={{ __html: t.footer_text }} />
      </footer>

    </div>
  )
}
