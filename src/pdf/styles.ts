import { StyleSheet } from '@react-pdf/renderer'

export const mm = (n: number) => n * 2.835

export const fmtEUR = (n: number) =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0)

export const fmtDate = (d: string | null | undefined): string =>
  d ? new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' }).format(new Date(d)) : '—'

export function formatIban(iban: string): string {
  return iban.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim()
}

export function makeStyles(primary: string) {
  return StyleSheet.create({
    page: {
      fontFamily: 'Helvetica',
      fontSize: 10,
      paddingTop: mm(20),
      paddingLeft: mm(25),
      paddingRight: mm(20),
      paddingBottom: mm(28),
      color: '#1F2937',
    },
    header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: mm(5) },
    headerLeft: { width: mm(50) },
    headerRight: { textAlign: 'right' },
    logo: { maxWidth: mm(45), maxHeight: mm(20), objectFit: 'contain' },
    firmName: { fontFamily: 'Helvetica-Bold', fontSize: 11, marginBottom: 3 },
    firmDetail: { fontSize: 9, color: '#6B7280', marginBottom: 1.5 },
    divider: { borderBottomWidth: 1.5, borderColor: primary, marginBottom: mm(5) },
    absenderzeile: {
      fontSize: 7, color: '#9CA3AF', marginBottom: mm(3),
      borderBottomWidth: 0.5, borderColor: '#E5E7EB', paddingBottom: mm(2),
    },
    addressBlock: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: mm(8) },
    kundeBlock: { fontSize: 10, lineHeight: 1.5 },
    kundeName: { fontFamily: 'Helvetica-Bold' },
    metaBlock: { fontSize: 9, color: '#4B5563', textAlign: 'right', lineHeight: 1.7 },
    metaLabel: { color: '#9CA3AF' },
    docNr: { fontFamily: 'Helvetica-Bold', fontSize: 16, color: primary, marginBottom: 3 },
    docTitel: { fontSize: 12, color: '#374151', marginBottom: mm(5) },
    kopftext: { fontSize: 10, lineHeight: 1.5, color: '#374151', marginBottom: mm(5) },
    leistungsortBox: {
      backgroundColor: '#F9FAFB', borderRadius: 3, padding: 8, marginBottom: mm(4),
      borderWidth: 0.5, borderColor: '#E5E7EB',
    },
    leistungsortText: { fontSize: 9, color: '#6B7280' },
    table: { marginBottom: mm(4) },
    tableHeaderRow: {
      flexDirection: 'row', backgroundColor: primary, paddingVertical: 6, paddingHorizontal: 4,
    },
    tableHeaderCell: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: '#FFFFFF' },
    tableRow: {
      flexDirection: 'row', paddingVertical: 5, paddingHorizontal: 4,
      borderBottomWidth: 0.5, borderColor: '#E5E7EB',
    },
    tableRowEven: { backgroundColor: '#F9FAFB' },
    cPos: { width: '6%', textAlign: 'center' },
    cDesc: { width: '42%', paddingRight: 4 },
    cMenge: { width: '10%', textAlign: 'right' },
    cEinheit: { width: '9%', textAlign: 'center' },
    cEp: { width: '16%', textAlign: 'right' },
    cGesamt: { width: '17%', textAlign: 'right', fontFamily: 'Helvetica-Bold' },
    totalsBlock: { alignSelf: 'flex-end', width: mm(65), marginBottom: mm(5) },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2.5 },
    totalDividerRow: {
      flexDirection: 'row', justifyContent: 'space-between',
      borderTopWidth: 1, borderColor: '#374151', paddingTop: 5, marginTop: 2,
    },
    totalLabel: { fontSize: 10, color: '#6B7280' },
    totalValue: { fontSize: 10, color: '#374151' },
    totalLabelBold: { fontSize: 12, fontFamily: 'Helvetica-Bold' },
    totalValueBold: { fontSize: 12, fontFamily: 'Helvetica-Bold' },
    notizenBox: {
      backgroundColor: '#FFFBEB', borderRadius: 3, padding: 8, marginBottom: mm(4),
      borderWidth: 0.5, borderColor: '#FDE68A',
    },
    notizenLabel: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#92400E', marginBottom: 3, textTransform: 'uppercase' },
    notizenText: { fontSize: 9, color: '#78350F', lineHeight: 1.4 },
    sectionLabel: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
    bodyText: { fontSize: 10, color: '#374151', lineHeight: 1.5 },
    signatureLine: { borderTopWidth: 0.75, borderColor: '#D1D5DB', width: mm(55), paddingTop: 4, marginTop: mm(10) },
    footer: { position: 'absolute', bottom: mm(10), left: mm(25), right: mm(20) },
    footerDivider: { borderTopWidth: 0.5, borderColor: '#D1D5DB', marginBottom: 5 },
    footerColumns: { flexDirection: 'row', justifyContent: 'space-between' },
    footerLeft: { fontSize: 7, color: '#9CA3AF', flex: 1, lineHeight: 1.55, paddingRight: 8 },
    footerRight: { fontSize: 7, color: '#9CA3AF', width: mm(50), lineHeight: 1.55 },
    pageNumber: { fontSize: 7, color: '#B0BAC5', textAlign: 'right', marginTop: 3 },
  })
}

export interface BetriebPdfData {
  id: string
  firmenname: string
  inhaber_name?: string | null
  strasse?: string | null
  plz?: string | null
  ort?: string | null
  telefon?: string | null
  email?: string | null
  website?: string | null
  steuernummer?: string | null
  ust_id?: string | null
  handelsregister?: string | null
  geschaeftsfuehrer?: string | null
  bank_name?: string | null
  iban?: string | null
  bic?: string | null
  primary_color?: string | null
  logo_storage_path?: string | null
  angebot_kopftext?: string | null
  angebot_fusstext?: string | null
  angebot_zahlungsbedingungen?: string | null
  angebot_gueltigkeit_tage?: number | null
  zahlungsziel_tage?: number | null
}

export interface KundePdfData {
  firmenname: string
  ansprechpartner?: string | null
  adresse?: string | null
  rechnungsadresse?: string | null
}
