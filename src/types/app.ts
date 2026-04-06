// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface SelbstauskunftSaq {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    saq_stakeholder?: string; // applookup -> URL zu 'StakeholderStamm' Record
    saq_fragebogen_typ?: LookupValue;
    saq_bewertungsperiode?: string;
    saq_versanddatum?: string; // Format: YYYY-MM-DD oder ISO String
    saq_antwortdatum?: string; // Format: YYYY-MM-DD oder ISO String
    saq_frage_1?: LookupValue;
    saq_frage_2?: LookupValue;
    saq_frage_3?: LookupValue;
    saq_escalation_flag?: boolean;
    saq_escalation_reason?: string;
    saq_gesamtstatus?: LookupValue;
    saq_kommentar?: string;
  };
}

export interface Whistleblowing {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    whistle_fallnummer?: string;
    whistle_kategorie?: LookupValue;
    whistle_beschreibung?: string;
    whistle_betroffene_stakeholder?: string;
    whistle_meldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    whistle_anonym?: boolean;
    whistle_beweisdokument?: string;
    whistle_status?: LookupValue;
    whistle_notizen?: string;
    whistle_escalation_status?: LookupValue;
  };
}

export interface Zertifikatsverwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    zert_stakeholder?: string; // applookup -> URL zu 'StakeholderStamm' Record
    zertifikat_typ?: LookupValue;
    zertifikat_id?: string;
    ausstellende_organisation?: string;
    ausstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    ablaufdatum?: string; // Format: YYYY-MM-DD oder ISO String
    zertifikat_dokument?: string;
    verifizierungsstatus?: LookupValue;
    ocr_namensabgleich?: LookupValue;
    ocr_siegel?: LookupValue;
    ocr_bemerkung?: string;
    zert_bemerkung?: string;
  };
}

export interface RisikoVektor {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    risiko_stakeholder?: string; // applookup -> URL zu 'StakeholderStamm' Record
    bewertungsdatum_risiko?: string; // Format: YYYY-MM-DD oder ISO String
    ituc_score?: number;
    transparency_score?: number;
    politische_stabilitaet?: LookupValue;
    klimarisiko?: LookupValue;
    branchenrisiko_score?: number;
    branchenrisiko_quelle?: string;
    gewichtung_umwelt?: number;
    gewichtung_soziales?: number;
    risiko_kommentar?: string;
    gewichtung_governance?: number;
    kombinations_score?: number;
    risikoklasse?: LookupValue;
  };
}

export interface StakeholderStamm {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    erp_kreditor_id?: string;
    firmenname?: string;
    stakeholder_typ?: LookupValue;
    ansprechpartner_vorname?: string;
    ansprechpartner_nachname?: string;
    ansprechpartner_email?: string;
    ansprechpartner_telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    stadt?: string;
    land?: string;
    geo_koordinaten?: GeoLocation; // { lat, long, info }
    warengruppe?: string;
    sektor?: string;
    coc_unterschrift?: boolean;
    coc_datum?: string; // Format: YYYY-MM-DD oder ISO String
    onboarding_status?: LookupValue;
    zahlungssperre?: boolean;
    beschaffungssperre?: boolean;
    stamm_bemerkung?: string;
  };
}

export interface MassnahmenplanCap {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    cap_stakeholder?: string; // applookup -> URL zu 'StakeholderStamm' Record
    cap_risikovektor?: string; // applookup -> URL zu 'RisikoVektor' Record
    cap_titel?: string;
    cap_beschreibung?: string;
    cap_verantwortlicher_vorname?: string;
    cap_verantwortlicher_nachname?: string;
    cap_prioritaet?: LookupValue;
    cap_status?: LookupValue;
    cap_deadline?: string; // Format: YYYY-MM-DD oder ISO String
    cap_umsetzungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    cap_beweisdokument?: string;
    cap_kommentar?: string;
  };
}

export interface EsgProfil {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    esg_stakeholder?: string; // applookup -> URL zu 'StakeholderStamm' Record
    bewertungsperiode?: string;
    bewertungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    saq_status?: LookupValue;
    saq_frist?: string; // Format: YYYY-MM-DD oder ISO String
    score_umwelt?: number;
    score_soziales?: number;
    score_governance?: number;
    score_gesamt?: number;
    pruefvermerk?: string;
    geprueft_von_vorname?: string;
    geprueft_von_nachname?: string;
    naechste_bewertung?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Vorfallmanagement {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    incident_bezeichnung?: string;
    incident_typ?: LookupValue;
    incident_beschreibung?: string;
    incident_datum?: string; // Format: YYYY-MM-DD oder ISO String
    incident_schweregrad?: LookupValue;
    incident_betroffene_stakeholder?: string;
    incident_zahlungssperre?: boolean;
    incident_beschaffungssperre?: boolean;
    incident_escalation_level?: LookupValue;
    incident_verantwortlicher_vorname?: string;
    incident_verantwortlicher_nachname?: string;
    incident_status?: LookupValue;
    incident_massnahmen?: string;
    incident_dokumente?: string;
  };
}

export const APP_IDS = {
  'SELBSTAUSKUNFT_(SAQ)': '69cfc765dd78dd6b5c2c365d',
  WHISTLEBLOWING: '69cfc768b70acd37238c41eb',
  ZERTIFIKATSVERWALTUNG: '69cfc27ec3416370c31aaecb',
  RISIKO_VEKTOR: '69cfc27f2510a0e613da6888',
  STAKEHOLDER_STAMM: '69cfc277f9190f04d6933868',
  'MASSNAHMENPLAN_(CAP)': '69cfc767d41d29f526e11812',
  ESG_PROFIL: '69cfc27e045964c402cfb401',
  VORFALLMANAGEMENT: '69cfc7670a0508519dd2c9e8',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'selbstauskunft_(saq)': {
    saq_fragebogen_typ: [{ key: "umwelt", label: "Umwelt" }, { key: "sozial", label: "Soziales" }, { key: "governance", label: "Governance" }, { key: "branchenmix", label: "Branchenmix" }],
    saq_frage_1: [{ key: "ja", label: "Ja" }, { key: "nein", label: "Nein" }, { key: "teilweise", label: "Teilweise" }],
    saq_frage_2: [{ key: "ja", label: "Ja" }, { key: "nein", label: "Nein" }, { key: "teilweise", label: "Teilweise" }],
    saq_frage_3: [{ key: "ja", label: "Ja" }, { key: "nein", label: "Nein" }, { key: "teilweise", label: "Teilweise" }],
    saq_gesamtstatus: [{ key: "vollstaendig", label: "Vollständig" }, { key: "unvollstaendig", label: "Unvollständig" }, { key: "kritisch", label: "Kritisch" }],
  },
  'whistleblowing': {
    whistle_kategorie: [{ key: "sozial", label: "Soziales" }, { key: "governance", label: "Governance" }, { key: "compliance", label: "Compliance" }, { key: "sonstiges", label: "Sonstiges" }, { key: "umwelt", label: "Umwelt" }],
    whistle_status: [{ key: "eingegangen", label: "Eingegangen" }, { key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "abgeschlossen", label: "Abgeschlossen" }],
    whistle_escalation_status: [{ key: "keine", label: "Keine" }, { key: "intern", label: "Intern" }, { key: "extern", label: "Extern" }],
  },
  'zertifikatsverwaltung': {
    zertifikat_typ: [{ key: "iso_14001", label: "ISO 14001 (Umweltmanagement)" }, { key: "iso_45001", label: "ISO 45001 (Arbeitssicherheit)" }, { key: "iso_9001", label: "ISO 9001 (Qualitätsmanagement)" }, { key: "sa8000", label: "SA8000 (Sozialstandards)" }, { key: "ecovadis", label: "EcoVadis-Bewertung" }, { key: "fsc", label: "FSC (Forstzertifizierung)" }, { key: "rspo", label: "RSPO (Palmöl)" }, { key: "fairtrade", label: "Fairtrade" }, { key: "eudr", label: "EUDR-Konformitätserklärung" }, { key: "coc", label: "Code of Conduct Bestätigung" }, { key: "sonstiges", label: "Sonstiges" }],
    verifizierungsstatus: [{ key: "ausstehend", label: "Ausstehend" }, { key: "in_pruefung", label: "In Prüfung" }, { key: "verifiziert", label: "Verifiziert" }, { key: "abgelehnt", label: "Abgelehnt" }, { key: "abgelaufen", label: "Abgelaufen" }],
    ocr_namensabgleich: [{ key: "uebereinstimmung", label: "Übereinstimmung" }, { key: "abweichung", label: "Abweichung festgestellt" }, { key: "nicht_geprueft", label: "Nicht geprüft" }],
    ocr_siegel: [{ key: "echt", label: "Siegel echt" }, { key: "zweifelhaft", label: "Siegel zweifelhaft" }, { key: "nicht_geprueft", label: "Nicht geprüft" }],
  },
  'risiko_vektor': {
    politische_stabilitaet: [{ key: "sehr_stabil", label: "Sehr stabil" }, { key: "stabil", label: "Stabil" }, { key: "maessig", label: "Mäßig" }, { key: "instabil", label: "Instabil" }, { key: "sehr_instabil", label: "Sehr instabil" }],
    klimarisiko: [{ key: "gering", label: "Gering" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }, { key: "sehr_hoch", label: "Sehr hoch" }],
    risikoklasse: [{ key: "low", label: "Low" }, { key: "medium", label: "Medium" }, { key: "high", label: "High" }],
  },
  'stakeholder_stamm': {
    stakeholder_typ: [{ key: "lieferant", label: "Lieferant" }, { key: "dienstleister", label: "Dienstleister" }, { key: "standort", label: "Standort" }, { key: "kunde", label: "Kunde" }],
    onboarding_status: [{ key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "abgeschlossen", label: "Abgeschlossen" }, { key: "blockiert", label: "Blockiert" }, { key: "ausstehend", label: "Ausstehend" }],
  },
  'maßnahmenplan_(cap)': {
    cap_prioritaet: [{ key: "mittel", label: "Mittel" }, { key: "niedrig", label: "Niedrig" }, { key: "hoch", label: "Hoch" }],
    cap_status: [{ key: "offen", label: "Offen" }, { key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "abgeschlossen", label: "Abgeschlossen" }],
  },
  'esg_profil': {
    saq_status: [{ key: "versendet", label: "Versendet" }, { key: "eingegangen", label: "Eingegangen" }, { key: "in_pruefung", label: "In Prüfung" }, { key: "abgeschlossen", label: "Abgeschlossen" }, { key: "ueberfaellig", label: "Überfällig" }, { key: "ausstehend", label: "Ausstehend" }],
  },
  'vorfallmanagement': {
    incident_typ: [{ key: "umwelt", label: "Umwelt" }, { key: "sozial", label: "Soziales" }, { key: "governance", label: "Governance" }, { key: "compliance", label: "Compliance" }, { key: "sonstiges", label: "Sonstiges" }],
    incident_schweregrad: [{ key: "niedrig", label: "Niedrig" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }],
    incident_escalation_level: [{ key: "keine", label: "Keine" }, { key: "intern", label: "Intern" }, { key: "extern", label: "Extern" }],
    incident_status: [{ key: "offen", label: "Offen" }, { key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "abgeschlossen", label: "Abgeschlossen" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'selbstauskunft_(saq)': {
    'saq_stakeholder': 'applookup/select',
    'saq_fragebogen_typ': 'lookup/select',
    'saq_bewertungsperiode': 'string/text',
    'saq_versanddatum': 'date/date',
    'saq_antwortdatum': 'date/date',
    'saq_frage_1': 'lookup/radio',
    'saq_frage_2': 'lookup/radio',
    'saq_frage_3': 'lookup/radio',
    'saq_escalation_flag': 'bool',
    'saq_escalation_reason': 'string/textarea',
    'saq_gesamtstatus': 'lookup/select',
    'saq_kommentar': 'string/textarea',
  },
  'whistleblowing': {
    'whistle_fallnummer': 'string/text',
    'whistle_kategorie': 'lookup/select',
    'whistle_beschreibung': 'string/textarea',
    'whistle_betroffene_stakeholder': 'multipleapplookup/select',
    'whistle_meldedatum': 'date/date',
    'whistle_anonym': 'bool',
    'whistle_beweisdokument': 'file',
    'whistle_status': 'lookup/select',
    'whistle_notizen': 'string/textarea',
    'whistle_escalation_status': 'lookup/select',
  },
  'zertifikatsverwaltung': {
    'zert_stakeholder': 'applookup/select',
    'zertifikat_typ': 'lookup/select',
    'zertifikat_id': 'string/text',
    'ausstellende_organisation': 'string/text',
    'ausstellungsdatum': 'date/date',
    'ablaufdatum': 'date/date',
    'zertifikat_dokument': 'file',
    'verifizierungsstatus': 'lookup/select',
    'ocr_namensabgleich': 'lookup/radio',
    'ocr_siegel': 'lookup/radio',
    'ocr_bemerkung': 'string/textarea',
    'zert_bemerkung': 'string/textarea',
  },
  'risiko_vektor': {
    'risiko_stakeholder': 'applookup/select',
    'bewertungsdatum_risiko': 'date/date',
    'ituc_score': 'number',
    'transparency_score': 'number',
    'politische_stabilitaet': 'lookup/select',
    'klimarisiko': 'lookup/select',
    'branchenrisiko_score': 'number',
    'branchenrisiko_quelle': 'string/text',
    'gewichtung_umwelt': 'number',
    'gewichtung_soziales': 'number',
    'risiko_kommentar': 'string/textarea',
    'gewichtung_governance': 'number',
    'kombinations_score': 'number',
    'risikoklasse': 'lookup/radio',
  },
  'stakeholder_stamm': {
    'erp_kreditor_id': 'string/text',
    'firmenname': 'string/text',
    'stakeholder_typ': 'lookup/select',
    'ansprechpartner_vorname': 'string/text',
    'ansprechpartner_nachname': 'string/text',
    'ansprechpartner_email': 'string/email',
    'ansprechpartner_telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'stadt': 'string/text',
    'land': 'string/text',
    'geo_koordinaten': 'geo',
    'warengruppe': 'string/text',
    'sektor': 'lookup/choice',
    'coc_unterschrift': 'bool',
    'coc_datum': 'date/date',
    'onboarding_status': 'lookup/select',
    'zahlungssperre': 'bool',
    'beschaffungssperre': 'bool',
    'stamm_bemerkung': 'string/textarea',
  },
  'maßnahmenplan_(cap)': {
    'cap_stakeholder': 'applookup/select',
    'cap_risikovektor': 'applookup/select',
    'cap_titel': 'string/text',
    'cap_beschreibung': 'string/textarea',
    'cap_verantwortlicher_vorname': 'string/text',
    'cap_verantwortlicher_nachname': 'string/text',
    'cap_prioritaet': 'lookup/select',
    'cap_status': 'lookup/select',
    'cap_deadline': 'date/date',
    'cap_umsetzungsdatum': 'date/date',
    'cap_beweisdokument': 'file',
    'cap_kommentar': 'string/textarea',
  },
  'esg_profil': {
    'esg_stakeholder': 'applookup/select',
    'bewertungsperiode': 'string/text',
    'bewertungsdatum': 'date/date',
    'saq_status': 'lookup/select',
    'saq_frist': 'date/date',
    'score_umwelt': 'number',
    'score_soziales': 'number',
    'score_governance': 'number',
    'score_gesamt': 'number',
    'pruefvermerk': 'string/textarea',
    'geprueft_von_vorname': 'string/text',
    'geprueft_von_nachname': 'string/text',
    'naechste_bewertung': 'date/date',
  },
  'vorfallmanagement': {
    'incident_bezeichnung': 'string/text',
    'incident_typ': 'lookup/select',
    'incident_beschreibung': 'string/textarea',
    'incident_datum': 'date/date',
    'incident_schweregrad': 'lookup/select',
    'incident_betroffene_stakeholder': 'multipleapplookup/select',
    'incident_zahlungssperre': 'bool',
    'incident_beschaffungssperre': 'bool',
    'incident_escalation_level': 'lookup/select',
    'incident_verantwortlicher_vorname': 'string/text',
    'incident_verantwortlicher_nachname': 'string/text',
    'incident_status': 'lookup/select',
    'incident_massnahmen': 'string/textarea',
    'incident_dokumente': 'file',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateSelbstauskunftSaq = StripLookup<SelbstauskunftSaq['fields']>;
export type CreateWhistleblowing = StripLookup<Whistleblowing['fields']>;
export type CreateZertifikatsverwaltung = StripLookup<Zertifikatsverwaltung['fields']>;
export type CreateRisikoVektor = StripLookup<RisikoVektor['fields']>;
export type CreateStakeholderStamm = StripLookup<StakeholderStamm['fields']>;
export type CreateMassnahmenplanCap = StripLookup<MassnahmenplanCap['fields']>;
export type CreateEsgProfil = StripLookup<EsgProfil['fields']>;
export type CreateVorfallmanagement = StripLookup<Vorfallmanagement['fields']>;