import { Document, Page, View, Text, Image } from '@react-pdf/renderer'
import { mm, fmtEUR, fmtDate, formatIban, makeStyles } from './styles'
import type { BetriebPdfData, KundePdfData } from './styles'

export interface RechnungPosition {
  id: string
  position_nr: number
  beschreibung: string
  menge: number
  einheit: string
  einzelpreis: number
  gesamt: number
}

export interface RechnungPdfData {
  rechnung: {
    id: string
    rechnung_nr: string
    netto_betrag: number
    mwst_satz: number
    mwst_betrag: number
    brutto_betrag: number
    rechnungsdatum: string
    faellig_am: string | null
    notizen: string | null
    positionen: RechnungPosition[]
  }
  betrieb: BetriebPdfData
  kunde: KundePdfData
  auftrag?: {
    auftrag_nr: string
    titel: string
  } | null
  logoDataUrl?: string
}

export function RechnungPDF({ data }: { data: RechnungPdfData }) {
  const primary = data.betrieb.primary_color || '#2563eb'
  const s = makeStyles(primary)

  const zahlungsziel = data.betrieb.zahlungsziel_tage ?? 14
  const faelligText = data.rechnung.faellig_am
    ? fmtDate(data.rechnung.faellig_am)
    : (() => {
        const d = new Date(data.rechnung.rechnungsdatum)
        d.setDate(d.getDate() + zahlungsziel)
        return fmtDate(d.toISOString())
      })()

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
            <Text><Text style={s.metaLabel}>Rechnungsdatum: </Text>{fmtDate(data.rechnung.rechnungsdatum)}</Text>
            <Text><Text style={s.metaLabel}>Fällig am:      </Text>{faelligText}</Text>
            <Text><Text style={s.metaLabel}>Rechnungs-Nr.:  </Text>{data.rechnung.rechnung_nr}</Text>
            {data.auftrag && (
              <Text><Text style={s.metaLabel}>Auftrags-Nr.:   </Text>{data.auftrag.auftrag_nr}</Text>
            )}
          </View>
        </View>

        {/* ── Titel ── */}
        <Text style={s.docNr}>RECHNUNG {data.rechnung.rechnung_nr}</Text>
        {data.auftrag && (
          <Text style={s.docTitel}>{data.auftrag.titel}</Text>
        )}

        <Text style={s.kopftext}>
          {'Sehr geehrte Damen und Herren,\n\nfür die erbrachten Leistungen erlauben wir uns, folgende Rechnung zu stellen:'}
        </Text>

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
          {data.rechnung.positionen.map((pos, idx) => (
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
            <Text style={s.totalValue}>{fmtEUR(Number(data.rechnung.netto_betrag))}</Text>
          </View>
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>zzgl. {data.rechnung.mwst_satz}% MwSt.</Text>
            <Text style={s.totalValue}>{fmtEUR(Number(data.rechnung.mwst_betrag))}</Text>
          </View>
          <View style={s.totalDividerRow}>
            <Text style={s.totalLabelBold}>Brutto</Text>
            <Text style={s.totalValueBold}>{fmtEUR(Number(data.rechnung.brutto_betrag))}</Text>
          </View>
        </View>

        {/* ── Zahlungsaufforderung ── */}
        <View style={{
          backgroundColor: '#F0FDF4', borderRadius: 3, padding: 10, marginBottom: mm(4),
          borderWidth: 0.75, borderColor: '#86EFAC',
        }}>
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10, color: '#166534', marginBottom: 4 }}>
            Zahlungsaufforderung
          </Text>
          <Text style={{ fontSize: 10, color: '#15803D', lineHeight: 1.5 }}>
            {`Bitte überweisen Sie den Betrag von ${fmtEUR(Number(data.rechnung.brutto_betrag))} bis zum ${faelligText} auf das unten angegebene Konto.`}
            {data.betrieb.iban ? `\n\nIBAN: ${formatIban(data.betrieb.iban)}` : ''}
            {data.betrieb.bank_name ? `  ·  ${data.betrieb.bank_name}` : ''}
          </Text>
        </View>

        {data.rechnung.notizen ? (
          <View style={s.notizenBox}>
            <Text style={s.notizenLabel}>Notizen</Text>
            <Text style={s.notizenText}>{data.rechnung.notizen}</Text>
          </View>
        ) : null}

        {/* ── § 14 UStG Hinweis ── */}
        <View style={{ marginTop: mm(3) }}>
          <Text style={{ fontSize: 7.5, color: '#9CA3AF', lineHeight: 1.5 }}>
            {steuerLine
              ? `Gemäß § 14 UStG: ${steuerLine}`
              : 'Gemäß § 14 UStG ausgestellte Rechnung.'}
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
