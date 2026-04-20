export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      betriebe: {
        Row: {
          id: string
          user_id: string | null
          created_at: string
          firmenname: string
          inhaber_name: string | null
          gewerk: string | null
          mitarbeiter: string | null
          land: string | null
          stundensatz_geselle: number | null
          stundensatz_meister: number | null
          zahlungsziel_tage: number | null
          datev_export: boolean | null
          mwst_satz_default: number | null
          strasse: string | null
          plz: string | null
          ort: string | null
          telefon: string | null
          email: string | null
          website: string | null
          steuernummer: string | null
          ust_id: string | null
          handelsregister: string | null
          geschaeftsfuehrer: string | null
          bank_name: string | null
          iban: string | null
          bic: string | null
          logo_storage_path: string | null
          primary_color: string | null
          angebot_kopftext: string | null
          angebot_fusstext: string | null
          angebot_zahlungsbedingungen: string | null
          angebot_gueltigkeit_tage: number | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          created_at?: string
          firmenname: string
          inhaber_name?: string | null
          gewerk?: string | null
          mitarbeiter?: string | null
          land?: string | null
          stundensatz_geselle?: number | null
          stundensatz_meister?: number | null
          zahlungsziel_tage?: number | null
          datev_export?: boolean | null
          mwst_satz_default?: number | null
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
          logo_storage_path?: string | null
          primary_color?: string | null
          angebot_kopftext?: string | null
          angebot_fusstext?: string | null
          angebot_zahlungsbedingungen?: string | null
          angebot_gueltigkeit_tage?: number | null
        }
        Update: {
          id?: string
          user_id?: string | null
          created_at?: string
          firmenname?: string
          inhaber_name?: string | null
          gewerk?: string | null
          mitarbeiter?: string | null
          land?: string | null
          stundensatz_geselle?: number | null
          stundensatz_meister?: number | null
          zahlungsziel_tage?: number | null
          datev_export?: boolean | null
          mwst_satz_default?: number | null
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
          logo_storage_path?: string | null
          primary_color?: string | null
          angebot_kopftext?: string | null
          angebot_fusstext?: string | null
          angebot_zahlungsbedingungen?: string | null
          angebot_gueltigkeit_tage?: number | null
        }
      }
      kunden: {
        Row: {
          id: string
          betrieb_id: string
          created_at: string
          updated_at: string | null
          firmenname: string
          ansprechpartner: string | null
          email: string | null
          telefon: string | null
          kundentyp: string | null
          adresse: string | null
          rechnungsadresse: string | null
          einsatzadresse_default: string | null
          ust_id: string | null
          notizen: string | null
          aktiv: boolean
        }
        Insert: {
          id?: string
          betrieb_id: string
          created_at?: string
          updated_at?: string | null
          firmenname: string
          ansprechpartner?: string | null
          email?: string | null
          telefon?: string | null
          kundentyp?: string | null
          adresse?: string | null
          rechnungsadresse?: string | null
          einsatzadresse_default?: string | null
          ust_id?: string | null
          notizen?: string | null
          aktiv?: boolean
        }
        Update: {
          id?: string
          betrieb_id?: string
          created_at?: string
          updated_at?: string | null
          firmenname?: string
          ansprechpartner?: string | null
          email?: string | null
          telefon?: string | null
          kundentyp?: string | null
          adresse?: string | null
          rechnungsadresse?: string | null
          einsatzadresse_default?: string | null
          ust_id?: string | null
          notizen?: string | null
          aktiv?: boolean
        }
      }
      rechnungen: {
        Row: {
          id: string
          betrieb_id: string
          kunde_id: string | null
          auftrag_id: string | null
          created_at: string
          rechnung_nr: string
          netto_betrag: number
          mwst_satz: number
          mwst_betrag: number
          brutto_betrag: number
          rechnungsdatum: string
          faellig_am: string | null
          status: string
          quelle: string | null
          notizen: string | null
          pdf_storage_path: string | null
        }
        Insert: {
          id?: string
          betrieb_id: string
          kunde_id?: string | null
          auftrag_id?: string | null
          created_at?: string
          rechnung_nr?: string
          netto_betrag?: number
          mwst_satz?: number
          mwst_betrag?: number
          brutto_betrag?: number
          rechnungsdatum: string
          faellig_am?: string | null
          status?: string
          quelle?: string | null
          notizen?: string | null
          pdf_storage_path?: string | null
        }
        Update: {
          id?: string
          betrieb_id?: string
          kunde_id?: string | null
          auftrag_id?: string | null
          created_at?: string
          rechnung_nr?: string
          netto_betrag?: number
          mwst_satz?: number
          mwst_betrag?: number
          brutto_betrag?: number
          rechnungsdatum?: string
          faellig_am?: string | null
          status?: string
          quelle?: string | null
          notizen?: string | null
          pdf_storage_path?: string | null
        }
      }
      positionen: {
        Row: {
          id: string
          rechnung_id: string
          position_nr: number
          beschreibung: string
          menge: number
          einheit: string
          einzelpreis: number
          gesamt: number
        }
        Insert: {
          id?: string
          rechnung_id: string
          position_nr: number
          beschreibung: string
          menge: number
          einheit?: string
          einzelpreis: number
          gesamt?: number
        }
        Update: {
          id?: string
          rechnung_id?: string
          position_nr?: number
          beschreibung?: string
          menge?: number
          einheit?: string
          einzelpreis?: number
        }
      }
      auftraege: {
        Row: {
          id: string
          betrieb_id: string
          kunde_id: string
          auftrag_nr: string
          titel: string
          beschreibung: string | null
          einsatzadresse: string | null
          leistungsumfang: string | null
          geschaetzte_dauer_stunden: number | null
          preistyp: string | null
          vereinbarter_preis: number | null
          status: Database['public']['Enums']['auftrag_status']
          crew_notizen: string | null
          notizen: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          betrieb_id: string
          kunde_id: string
          titel: string
          beschreibung?: string | null
          einsatzadresse?: string | null
          leistungsumfang?: string | null
          geschaetzte_dauer_stunden?: number | null
          preistyp?: string | null
          vereinbarter_preis?: number | null
          status?: Database['public']['Enums']['auftrag_status']
          crew_notizen?: string | null
          notizen?: string | null
        }
        Update: {
          id?: string
          betrieb_id?: string
          kunde_id?: string
          titel?: string
          beschreibung?: string | null
          einsatzadresse?: string | null
          leistungsumfang?: string | null
          geschaetzte_dauer_stunden?: number | null
          preistyp?: string | null
          vereinbarter_preis?: number | null
          status?: Database['public']['Enums']['auftrag_status']
          crew_notizen?: string | null
          notizen?: string | null
        }
      }
      angebote: {
        Row: {
          id: string
          betrieb_id: string
          auftrag_id: string
          angebot_nr: string
          titel: string
          netto_betrag: number
          mwst_satz: number
          mwst_betrag: number
          brutto_betrag: number
          gueltig_bis: string | null
          status: Database['public']['Enums']['angebot_status']
          pdf_storage_path: string | null
          versendet_am: string | null
          angenommen_am: string | null
          notizen: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          betrieb_id: string
          auftrag_id: string
          titel: string
          netto_betrag?: number
          mwst_satz?: number
          mwst_betrag?: number
          brutto_betrag?: number
          gueltig_bis?: string | null
          status?: Database['public']['Enums']['angebot_status']
          notizen?: string | null
        }
        Update: {
          id?: string
          betrieb_id?: string
          auftrag_id?: string
          titel?: string
          netto_betrag?: number
          mwst_satz?: number
          mwst_betrag?: number
          brutto_betrag?: number
          gueltig_bis?: string | null
          status?: Database['public']['Enums']['angebot_status']
          pdf_storage_path?: string | null
          notizen?: string | null
        }
      }
      angebot_positionen: {
        Row: {
          id: string
          angebot_id: string
          position_nr: number
          beschreibung: string
          menge: number
          einheit: string
          einzelpreis: number
          gesamt: number
        }
        Insert: {
          id?: string
          angebot_id: string
          position_nr: number
          beschreibung: string
          menge?: number
          einheit?: string
          einzelpreis?: number
        }
        Update: {
          id?: string
          angebot_id?: string
          position_nr?: number
          beschreibung?: string
          menge?: number
          einheit?: string
          einzelpreis?: number
        }
      }
      dokumente: {
        Row: {
          id: string
          betrieb_id: string
          auftrag_id: string | null
          typ: string
          dateiname: string
          storage_path: string
          bucket_name: string
          mime_type: string | null
          dateigroesse_bytes: number | null
          hochgeladen_von: string | null
          notizen: string | null
          created_at: string
        }
        Insert: {
          id?: string
          betrieb_id: string
          auftrag_id?: string | null
          typ?: string
          dateiname: string
          storage_path: string
          bucket_name?: string
          mime_type?: string | null
          dateigroesse_bytes?: number | null
          hochgeladen_von?: string | null
          notizen?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          betrieb_id?: string
          auftrag_id?: string | null
          typ?: string
          dateiname?: string
          storage_path?: string
          mime_type?: string | null
          dateigroesse_bytes?: number | null
          hochgeladen_von?: string | null
          notizen?: string | null
        }
      }
      mitarbeiter: {
        Row: {
          id: string
          betrieb_id: string
          vorname: string
          nachname: string
          rolle: Database['public']['Enums']['mitarbeiter_rolle']
          telefon: string | null
          email: string | null
          farbe: string
          notizen: string | null
          aktiv: boolean
          created_at: string
        }
        Insert: {
          id?: string
          betrieb_id: string
          vorname: string
          nachname: string
          rolle: Database['public']['Enums']['mitarbeiter_rolle']
          telefon?: string | null
          email?: string | null
          farbe?: string
          notizen?: string | null
          aktiv?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          betrieb_id?: string
          vorname?: string
          nachname?: string
          rolle?: Database['public']['Enums']['mitarbeiter_rolle']
          telefon?: string | null
          email?: string | null
          farbe?: string
          notizen?: string | null
          aktiv?: boolean
        }
      }
      zuweisungen: {
        Row: {
          id: string
          betrieb_id: string
          auftrag_id: string
          mitarbeiter_id: string
          start_date: string
          end_date: string
          status: Database['public']['Enums']['zuweisung_status']
          notizen: string | null
          created_at: string
        }
        Insert: {
          id?: string
          betrieb_id: string
          auftrag_id: string
          mitarbeiter_id: string
          start_date: string
          end_date: string
          status?: Database['public']['Enums']['zuweisung_status']
          notizen?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          betrieb_id?: string
          auftrag_id?: string
          mitarbeiter_id?: string
          start_date?: string
          end_date?: string
          status?: Database['public']['Enums']['zuweisung_status']
          notizen?: string | null
        }
      }
      abwesenheiten: {
        Row: {
          id: string
          betrieb_id: string
          mitarbeiter_id: string
          typ: Database['public']['Enums']['abwesenheit_typ']
          start_date: string
          end_date: string
          status: Database['public']['Enums']['abwesenheit_status']
          notizen: string | null
          created_at: string
        }
        Insert: {
          id?: string
          betrieb_id: string
          mitarbeiter_id: string
          typ: Database['public']['Enums']['abwesenheit_typ']
          start_date: string
          end_date: string
          status?: Database['public']['Enums']['abwesenheit_status']
          notizen?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          betrieb_id?: string
          mitarbeiter_id?: string
          typ?: Database['public']['Enums']['abwesenheit_typ']
          start_date?: string
          end_date?: string
          status?: Database['public']['Enums']['abwesenheit_status']
          notizen?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      user_betrieb_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      auftrag_status:
        | 'anfrage'
        | 'angebot'
        | 'angenommen'
        | 'geplant'
        | 'in_bearbeitung'
        | 'abgeschlossen'
        | 'berechnet'
        | 'bezahlt'
        | 'storniert'
      angebot_status:
        | 'entwurf'
        | 'versendet'
        | 'angenommen'
        | 'abgelehnt'
      mitarbeiter_rolle:
        | 'meister'
        | 'geselle'
        | 'azubi'
        | 'hilfskraft'
      zuweisung_status:
        | 'geplant'
        | 'bestaetigt'
        | 'abgeschlossen'
        | 'storniert'
      abwesenheit_typ:
        | 'urlaub'
        | 'krank'
        | 'fortbildung'
        | 'sonstiges'
      abwesenheit_status:
        | 'beantragt'
        | 'genehmigt'
        | 'abgelehnt'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
