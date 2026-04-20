import { Document, Page, View, Text, Image } from '@react-pdf/renderer'
import type { AngebotPosition } from '../types/db'
import { mm, fmtEUR, fmtDate, formatIban, makeStyles } from './styles'
import type { BetriebPdfData, KundePdfData } from './styles'

export interface AngebotPdfData {
  angebot: {
    id: string
    angebot_nr: string
    titel: string
    netto_betrag: number
    mwst_satz: number
    mwst_betrag: number
    brutto_betrag: number
    gueltig_bis: string | null
    created_at: string
    notizen: string | null
    angebot_positionen: AngebotPosition[]
  }
  betrieb: BetriebPdfData
  kunde: KundePdfData
  auftrag: {
    auftrag_nr: string
    titel: string
    einsatzadresse?: string | null
  }
  logoDataUrl?: string
}

export function AngebotPDF({ data }: { data: AngebotPdfData }) {
  const primary = data.betrieb.primary_color || '#2563eb'
  const s = makeStyles(primary)

  const gueltigBisDate = data.angebot.gueltig_bis
    ? data.angebot.gueltig_bis
    : (() => {
        const d = new Date(data.angebot.created_at)
        d.setDate(d.getDate() + (data.betrieb.angebot_gueltigkeit_tage ?? 30))
        return d.toISOString()
      })()

  const kopftext =
    data.betrieb.angebot_kopftext ||
    'Sehr geehrte Damen und Herren,\n\nwir freuen uns, Ihnen folgendes Angebot unterbreiten zu dürfen:'

  const fusstext =
    data.betrieb.angebot_fusstext ||
    'Wir würden uns freuen, den Auftrag von Ihnen zu erhalten.\n\nMit freundlichen Grüßen'

  const zahlungsbedingungen =
    data.betrieb.angebot_zahlungsbedingungen ||
    'Zahlbar innerhalb von 14 Tagen nach Erhalt der Rechnung ohne Abzug.'

  const anschrift = [data.betrieb.strasse, `${data.betrieb.plz ?? ''} ${data.betrieb.ort ?? ''}`.trim()]
    .filter(Boolean).join(', ')
  const absenderzeile = [data.betrieb.firmenname, anschrift].filter(Boolean).join(' · ')
  const kundeAdresse = data.kunde.rechnungsadresse || data.kunde.adresse || ''
  const kontaktLine = [data.betrieb.telefon, data.betrieb.email, data.betrieb.website].filter(Boolean).join(' · ')
  const steuerLine = [
    data.betrieb.steuernummer && `Steuer-Nr.: ${data.betrieb.steuernummer}`,
    data.betrieb.ust_id && `USt-IdNr.: ${data.betrieb.ust_id}`,
  ].filter(Boolean).join(' · ')
  const hrLine = [
    data.betrieb.handelsregister,
    data.betrieb.geschaeftsfuehrer && `GF: ${data.betrieb.geschaeftsfuehrer}`,
  ].filter(Boolean).join(' · ')

  return (
    <Document>
      <Page size="A4" style={s.page}>

        {/* ── Briefkopf ── */}
        <View style={s.header}>
          <View style={s.headerLeft}>
            {data.logoDataUrl ? <Image src={data.logoDataUrl} style={s.logo} /> : <View />}
          </View>
          <View style={s.headerRight}>
            <Text style={s.firmName}>{data.betrieb.firmenname}</Text>
            {data.betrieb.strasse && <Text style={s.firmDetail}>{data.betrieb.strasse}</Text>}
            {(data.betrieb.plz || data.betrieb.ort) && (
              <Text style={s.firmDetail}>{`${data.betrieb.plz ?? ''} ${data.betrieb.ort ?? ''}`.trim()}</Text>
            )}
            {data.betrieb.telefon && <Text style={s.firmDetail}>{data.betrieb.telefon}</Text>}
            {data.betrieb.email && <Text style={s.firmDetail}>{data.betrieb.email}</Text>}
            {data.betrieb.website && <Text style={s.firmDetail}>{data.betrieb.website}</Text>}
          </View>
        </View>

        <View style={s.divider} />
        {absenderzeile ? <Text style={s.absenderzeile}>{absenderzeile}</Text> : null}

        {/* ── Kunden-Adressblock + Meta ── */}
        <View style={s.addressBlock}>
          <View style={s.kundeBlock}>
            {data.kunde.ansprechpartner ? <Text>{data.kunde.ansprechpartner}</Text> : null}
            <Text style={s.kundeName}>{data.kunde.firmenname}</Text>
            {kundeAdresse ? <Text>{kundeAdresse}</Text> : null}
          </View>
          <View style={s.metaBlock}>
            <Text><Text style={s.metaLabel}>Datum:       </Text>{fmtDate(data.angebot.created_at)}</Text>
            <Text><Text style={s.metaLabel}>Gültig bis:  </Text>{fmtDate(gueltigBisDate)}</Text>
            <Text><Text style={s.metaLabel}>Angebots-Nr.:</Text> {data.angebot.angebot_nr}</Text>
            <Text><Text style={s.metaLabel}>Auftrags-Nr.:</Text> {data.auftrag.auftrag_nr}</Text>
          </View>
        </View>

        {/* ── Titel ── */}
        <Text style={s.docNr}>ANGEBOT {data.angebot.angebot_nr}</Text>
        <Text style={s.docTitel}>{data.angebot.titel}</Text>

        <Text style={s.kopftext}>{kopftext}</Text>

        {data.auftrag.einsatzadresse ? (
          <View style={s.leistungsortBox}>
            <Text style={s.leistungsortText}>Leistungsort: {data.auftrag.einsatzadresse}</Text>
          </View>
        ) : null}

        {/* ── Positionen-Tabelle ── */}
        <View style={s.table}>
          <View style={s.tableHeaderRow}>
            <Text style={[s.tableHeaderCell, s.cPos]}>Pos</Text>
            <Text style={[s.tableHeaderCell, s.cDesc]}>Beschreibung</Text>
            <Text style={[s.tableHeaderCell, s.cMenge]}>Menge</Text>
            <Text style={[s.tableHeaderCell, s.cEinheit]}>Einh.</Text>
            <Text style={[s.tableHeaderCell, s.cEp]}>Einzelpreis</Text>
            <Text style={[s.tableHeaderCell, s.cGesamt]}>Gesamt</Text>
          </View>
          {data.angebot.angebot_positionen.map((pos, idx) => (
            <View key={pos.id} style={[s.tableRow, idx % 2 === 0 ? s.tableRowEven : {}]} wrap={false}>
              <Text style={s.cPos}>{pos.position_nr}</Text>
              <Text style={s.cDesc}>{pos.beschreibung}</Text>
              <Text style={s.cMenge}>{Number(pos.menge)}</Text>
              <Text style={s.cEinheit}>{pos.einheit}</Text>
              <Text style={s.cEp}>{fmtEUR(Number(pos.einzelpreis))}</Text>
              <Text style={s.cGesamt}>{fmtEUR(Number(pos.gesamt))}</Text>
            </View>
          ))}
        </View>

        {/* ── Totals ── */}
        <View style={s.totalsBlock}>
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>Netto</Text>
            <Text style={s.totalValue}>{fmtEUR(Number(data.angebot.netto_betrag))}</Text>
          </View>
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>zzgl. {data.angebot.mwst_satz}% MwSt.</Text>
            <Text style={s.totalValue}>{fmtEUR(Number(data.angebot.mwst_betrag))}</Text>
          </View>
          <View style={s.totalDividerRow}>
            <Text style={s.totalLabelBold}>Brutto</Text>
            <Text style={s.totalValueBold}>{fmtEUR(Number(data.angebot.brutto_betrag))}</Text>
          </View>
        </View>

        {data.angebot.notizen ? (
          <View style={s.notizenBox}>
            <Text style={s.notizenLabel}>Notizen</Text>
            <Text style={s.notizenText}>{data.angebot.notizen}</Text>
          </View>
        ) : null}

        <View style={{ marginTop: 10 }}>
          <Text style={s.sectionLabel}>Zahlungsbedingungen</Text>
          <Text style={s.bodyText}>{zahlungsbedingungen}</Text>
        </View>
        <View style={{ marginTop: 14 }}>
          <Text style={s.bodyText}>{fusstext}</Text>
        </View>
        <View style={s.signatureLine}>
          <Text style={{ fontSize: 9, color: '#6B7280' }}>
            {data.betrieb.inhaber_name || data.betrieb.firmenname}
          </Text>
        </View>

        {/* ── Footer ── */}
        <View fixed style={s.footer}>
          <View style={s.footerDivider} />
          <View style={s.footerColumns}>
            <View style={s.footerLeft}>
              <Text>{absenderzeile}</Text>
              {kontaktLine ? <Text>{kontaktLine}</Text> : null}
              {steuerLine ? <Text>{steuerLine}</Text> : null}
              {hrLine ? <Text>{hrLine}</Text> : null}
            </View>
            <View style={s.footerRight}>
              {data.betrieb.bank_name ? <Text>Bankverbindung: {data.betrieb.bank_name}</Text> : null}
              {data.betrieb.iban ? <Text>IBAN: {formatIban(data.betrieb.iban)}</Text> : null}
              {data.betrieb.bic ? <Text>BIC: {data.betrieb.bic}</Text> : null}
            </View>
          </View>
          <Text style={s.pageNumber} render={({ pageNumber, totalPages }) => `Seite ${pageNumber} von ${totalPages}`} fixed />
        </View>

      </Page>
    </Document>
  )
}
