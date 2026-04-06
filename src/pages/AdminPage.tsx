import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { SelbstauskunftSaq, Whistleblowing, Zertifikatsverwaltung, RisikoVektor, StakeholderStamm, MassnahmenplanCap, EsgProfil, Vorfallmanagement } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { SelbstauskunftSaqDialog } from '@/components/dialogs/SelbstauskunftSaqDialog';
import { SelbstauskunftSaqViewDialog } from '@/components/dialogs/SelbstauskunftSaqViewDialog';
import { WhistleblowingDialog } from '@/components/dialogs/WhistleblowingDialog';
import { WhistleblowingViewDialog } from '@/components/dialogs/WhistleblowingViewDialog';
import { ZertifikatsverwaltungDialog } from '@/components/dialogs/ZertifikatsverwaltungDialog';
import { ZertifikatsverwaltungViewDialog } from '@/components/dialogs/ZertifikatsverwaltungViewDialog';
import { RisikoVektorDialog } from '@/components/dialogs/RisikoVektorDialog';
import { RisikoVektorViewDialog } from '@/components/dialogs/RisikoVektorViewDialog';
import { StakeholderStammDialog } from '@/components/dialogs/StakeholderStammDialog';
import { StakeholderStammViewDialog } from '@/components/dialogs/StakeholderStammViewDialog';
import { MassnahmenplanCapDialog } from '@/components/dialogs/MassnahmenplanCapDialog';
import { MassnahmenplanCapViewDialog } from '@/components/dialogs/MassnahmenplanCapViewDialog';
import { EsgProfilDialog } from '@/components/dialogs/EsgProfilDialog';
import { EsgProfilViewDialog } from '@/components/dialogs/EsgProfilViewDialog';
import { VorfallmanagementDialog } from '@/components/dialogs/VorfallmanagementDialog';
import { VorfallmanagementViewDialog } from '@/components/dialogs/VorfallmanagementViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconPencil, IconTrash, IconPlus, IconFilter, IconX, IconArrowsUpDown, IconArrowUp, IconArrowDown, IconSearch, IconCopy, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function fmtDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

// Field metadata per entity for bulk edit and column filters
const SELBSTAUSKUNFTSAQ_FIELDS = [
  { key: 'saq_stakeholder', label: 'Stakeholder', type: 'applookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'saq_fragebogen_typ', label: 'Fragebogen-Typ / Branche', type: 'lookup/select', options: [{ key: 'umwelt', label: 'Umwelt' }, { key: 'sozial', label: 'Soziales' }, { key: 'governance', label: 'Governance' }, { key: 'branchenmix', label: 'Branchenmix' }] },
  { key: 'saq_bewertungsperiode', label: 'Bewertungsperiode', type: 'string/text' },
  { key: 'saq_versanddatum', label: 'Versanddatum', type: 'date/date' },
  { key: 'saq_antwortdatum', label: 'Antwortdatum', type: 'date/date' },
  { key: 'saq_frage_1', label: 'Wurden in den letzten 12 Monaten Umweltverstöße festgestellt?', type: 'lookup/radio', options: [{ key: 'ja', label: 'Ja' }, { key: 'nein', label: 'Nein' }, { key: 'teilweise', label: 'Teilweise' }] },
  { key: 'saq_frage_2', label: 'Existiert ein zertifiziertes Umweltmanagementsystem?', type: 'lookup/radio', options: [{ key: 'ja', label: 'Ja' }, { key: 'nein', label: 'Nein' }, { key: 'teilweise', label: 'Teilweise' }] },
  { key: 'saq_frage_3', label: 'Gab es in den letzten 12 Monaten Arbeitsunfälle mit Ausfallzeit?', type: 'lookup/radio', options: [{ key: 'ja', label: 'Ja' }, { key: 'nein', label: 'Nein' }, { key: 'teilweise', label: 'Teilweise' }] },
  { key: 'saq_escalation_flag', label: 'Eskalations-Flag (kritische Antwort)', type: 'bool' },
  { key: 'saq_escalation_reason', label: 'Eskalationsgrund', type: 'string/textarea' },
  { key: 'saq_gesamtstatus', label: 'Gesamtstatus der Selbstauskunft', type: 'lookup/select', options: [{ key: 'vollstaendig', label: 'Vollständig' }, { key: 'unvollstaendig', label: 'Unvollständig' }, { key: 'kritisch', label: 'Kritisch' }] },
  { key: 'saq_kommentar', label: 'Kommentar', type: 'string/textarea' },
];
const WHISTLEBLOWING_FIELDS = [
  { key: 'whistle_fallnummer', label: 'Fallnummer', type: 'string/text' },
  { key: 'whistle_kategorie', label: 'Meldekategorie', type: 'lookup/select', options: [{ key: 'sozial', label: 'Soziales' }, { key: 'governance', label: 'Governance' }, { key: 'compliance', label: 'Compliance' }, { key: 'sonstiges', label: 'Sonstiges' }, { key: 'umwelt', label: 'Umwelt' }] },
  { key: 'whistle_beschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'whistle_betroffene_stakeholder', label: 'Betroffene Stakeholder (optional)', type: 'multipleapplookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'whistle_meldedatum', label: 'Datum der Meldung', type: 'date/date' },
  { key: 'whistle_anonym', label: 'Anonymität gewünscht', type: 'bool' },
  { key: 'whistle_beweisdokument', label: 'Beweisdokument (optional)', type: 'file' },
  { key: 'whistle_status', label: 'Bearbeitungsstatus', type: 'lookup/select', options: [{ key: 'eingegangen', label: 'Eingegangen' }, { key: 'in_bearbeitung', label: 'In Bearbeitung' }, { key: 'abgeschlossen', label: 'Abgeschlossen' }] },
  { key: 'whistle_notizen', label: 'Interne Notizen', type: 'string/textarea' },
  { key: 'whistle_escalation_status', label: 'Eskalationsstatus', type: 'lookup/select', options: [{ key: 'keine', label: 'Keine' }, { key: 'intern', label: 'Intern' }, { key: 'extern', label: 'Extern' }] },
];
const ZERTIFIKATSVERWALTUNG_FIELDS = [
  { key: 'zert_stakeholder', label: 'Stakeholder', type: 'applookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'zertifikat_typ', label: 'Zertifikatstyp', type: 'lookup/select', options: [{ key: 'iso_14001', label: 'ISO 14001 (Umweltmanagement)' }, { key: 'iso_45001', label: 'ISO 45001 (Arbeitssicherheit)' }, { key: 'iso_9001', label: 'ISO 9001 (Qualitätsmanagement)' }, { key: 'sa8000', label: 'SA8000 (Sozialstandards)' }, { key: 'ecovadis', label: 'EcoVadis-Bewertung' }, { key: 'fsc', label: 'FSC (Forstzertifizierung)' }, { key: 'rspo', label: 'RSPO (Palmöl)' }, { key: 'fairtrade', label: 'Fairtrade' }, { key: 'eudr', label: 'EUDR-Konformitätserklärung' }, { key: 'coc', label: 'Code of Conduct Bestätigung' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'zertifikat_id', label: 'Zertifikats-ID / Nummer', type: 'string/text' },
  { key: 'ausstellende_organisation', label: 'Ausstellende Organisation', type: 'string/text' },
  { key: 'ausstellungsdatum', label: 'Ausstellungsdatum', type: 'date/date' },
  { key: 'ablaufdatum', label: 'Ablaufdatum', type: 'date/date' },
  { key: 'zertifikat_dokument', label: 'Zertifikat (PDF-Upload)', type: 'file' },
  { key: 'verifizierungsstatus', label: 'Verifizierungsstatus', type: 'lookup/select', options: [{ key: 'ausstehend', label: 'Ausstehend' }, { key: 'in_pruefung', label: 'In Prüfung' }, { key: 'verifiziert', label: 'Verifiziert' }, { key: 'abgelehnt', label: 'Abgelehnt' }, { key: 'abgelaufen', label: 'Abgelaufen' }] },
  { key: 'ocr_namensabgleich', label: 'OCR-Prüfung: Namensabgleich', type: 'lookup/radio', options: [{ key: 'uebereinstimmung', label: 'Übereinstimmung' }, { key: 'abweichung', label: 'Abweichung festgestellt' }, { key: 'nicht_geprueft', label: 'Nicht geprüft' }] },
  { key: 'ocr_siegel', label: 'OCR-Prüfung: Siegelverifizierung', type: 'lookup/radio', options: [{ key: 'echt', label: 'Siegel echt' }, { key: 'zweifelhaft', label: 'Siegel zweifelhaft' }, { key: 'nicht_geprueft', label: 'Nicht geprüft' }] },
  { key: 'ocr_bemerkung', label: 'OCR-Prüfbemerkung', type: 'string/textarea' },
  { key: 'zert_bemerkung', label: 'Allgemeine Bemerkung', type: 'string/textarea' },
];
const RISIKOVEKTOR_FIELDS = [
  { key: 'risiko_stakeholder', label: 'Stakeholder', type: 'applookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'bewertungsdatum_risiko', label: 'Bewertungsdatum', type: 'date/date' },
  { key: 'ituc_score', label: 'ITUC Global Rights Index Score (1–5+)', type: 'number' },
  { key: 'transparency_score', label: 'Transparency International CPI Score (0–100)', type: 'number' },
  { key: 'politische_stabilitaet', label: 'Politische Stabilität', type: 'lookup/select', options: [{ key: 'sehr_stabil', label: 'Sehr stabil' }, { key: 'stabil', label: 'Stabil' }, { key: 'maessig', label: 'Mäßig' }, { key: 'instabil', label: 'Instabil' }, { key: 'sehr_instabil', label: 'Sehr instabil' }] },
  { key: 'klimarisiko', label: 'Klimarisiko (Hochwasser/Dürre)', type: 'lookup/select', options: [{ key: 'gering', label: 'Gering' }, { key: 'mittel', label: 'Mittel' }, { key: 'hoch', label: 'Hoch' }, { key: 'sehr_hoch', label: 'Sehr hoch' }] },
  { key: 'branchenrisiko_score', label: 'Branchenrisiko-Score (0–100)', type: 'number' },
  { key: 'branchenrisiko_quelle', label: 'Quelle des Branchenindex', type: 'string/text' },
  { key: 'gewichtung_umwelt', label: 'Gewichtungsfaktor Umwelt (%)', type: 'number' },
  { key: 'gewichtung_soziales', label: 'Gewichtungsfaktor Soziales (%)', type: 'number' },
  { key: 'risiko_kommentar', label: 'Bewertungskommentar', type: 'string/textarea' },
  { key: 'gewichtung_governance', label: 'Gewichtungsfaktor Governance (%)', type: 'number' },
  { key: 'kombinations_score', label: 'Kombinations-Score (0–100)', type: 'number' },
  { key: 'risikoklasse', label: 'Risikoklasse', type: 'lookup/radio', options: [{ key: 'low', label: 'Low' }, { key: 'medium', label: 'Medium' }, { key: 'high', label: 'High' }] },
];
const STAKEHOLDERSTAMM_FIELDS = [
  { key: 'erp_kreditor_id', label: 'ERP-Kreditoren-ID', type: 'string/text' },
  { key: 'firmenname', label: 'Firmenname', type: 'string/text' },
  { key: 'stakeholder_typ', label: 'Stakeholder-Typ', type: 'lookup/select', options: [{ key: 'lieferant', label: 'Lieferant' }, { key: 'dienstleister', label: 'Dienstleister' }, { key: 'standort', label: 'Standort' }, { key: 'kunde', label: 'Kunde' }] },
  { key: 'ansprechpartner_vorname', label: 'Vorname Ansprechpartner', type: 'string/text' },
  { key: 'ansprechpartner_nachname', label: 'Nachname Ansprechpartner', type: 'string/text' },
  { key: 'ansprechpartner_email', label: 'E-Mail Ansprechpartner', type: 'string/email' },
  { key: 'ansprechpartner_telefon', label: 'Telefon Ansprechpartner', type: 'string/tel' },
  { key: 'strasse', label: 'Straße', type: 'string/text' },
  { key: 'hausnummer', label: 'Hausnummer', type: 'string/text' },
  { key: 'plz', label: 'Postleitzahl', type: 'string/text' },
  { key: 'stadt', label: 'Stadt', type: 'string/text' },
  { key: 'land', label: 'Land', type: 'string/text' },
  { key: 'geo_koordinaten', label: 'Geografische Koordinaten (Standort)', type: 'geo' },
  { key: 'warengruppe', label: 'Warengruppe', type: 'string/text' },
  { key: 'sektor', label: 'Sektor / Branche', type: 'lookup/choice' },
  { key: 'coc_unterschrift', label: 'Code of Conduct (CoC) unterzeichnet', type: 'bool' },
  { key: 'coc_datum', label: 'Datum der CoC-Unterzeichnung', type: 'date/date' },
  { key: 'onboarding_status', label: 'Onboarding-Status', type: 'lookup/select', options: [{ key: 'in_bearbeitung', label: 'In Bearbeitung' }, { key: 'abgeschlossen', label: 'Abgeschlossen' }, { key: 'blockiert', label: 'Blockiert' }, { key: 'ausstehend', label: 'Ausstehend' }] },
  { key: 'zahlungssperre', label: 'Zahlungssperre aktiv', type: 'bool' },
  { key: 'beschaffungssperre', label: 'Beschaffungssperre aktiv', type: 'bool' },
  { key: 'stamm_bemerkung', label: 'Bemerkungen', type: 'string/textarea' },
];
const MASSNAHMENPLANCAP_FIELDS = [
  { key: 'cap_stakeholder', label: 'Stakeholder', type: 'applookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'cap_risikovektor', label: 'Risiko-Vektor', type: 'applookup/select', targetEntity: 'risiko_vektor', targetAppId: 'RISIKO_VEKTOR', displayField: 'branchenrisiko_quelle' },
  { key: 'cap_titel', label: 'Maßnahmentitel', type: 'string/text' },
  { key: 'cap_beschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'cap_verantwortlicher_vorname', label: 'Verantwortlicher – Vorname', type: 'string/text' },
  { key: 'cap_verantwortlicher_nachname', label: 'Verantwortlicher – Nachname', type: 'string/text' },
  { key: 'cap_prioritaet', label: 'Priorität', type: 'lookup/select', options: [{ key: 'mittel', label: 'Mittel' }, { key: 'niedrig', label: 'Niedrig' }, { key: 'hoch', label: 'Hoch' }] },
  { key: 'cap_status', label: 'Status', type: 'lookup/select', options: [{ key: 'offen', label: 'Offen' }, { key: 'in_bearbeitung', label: 'In Bearbeitung' }, { key: 'abgeschlossen', label: 'Abgeschlossen' }] },
  { key: 'cap_deadline', label: 'Deadline', type: 'date/date' },
  { key: 'cap_umsetzungsdatum', label: 'Umsetzungsdatum', type: 'date/date' },
  { key: 'cap_beweisdokument', label: 'Beweisdokument', type: 'file' },
  { key: 'cap_kommentar', label: 'Kommentar', type: 'string/textarea' },
];
const ESGPROFIL_FIELDS = [
  { key: 'esg_stakeholder', label: 'Stakeholder', type: 'applookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'bewertungsperiode', label: 'Bewertungsperiode', type: 'string/text' },
  { key: 'bewertungsdatum', label: 'Datum der Bewertung', type: 'date/date' },
  { key: 'saq_status', label: 'SAQ-Status', type: 'lookup/select', options: [{ key: 'versendet', label: 'Versendet' }, { key: 'eingegangen', label: 'Eingegangen' }, { key: 'in_pruefung', label: 'In Prüfung' }, { key: 'abgeschlossen', label: 'Abgeschlossen' }, { key: 'ueberfaellig', label: 'Überfällig' }, { key: 'ausstehend', label: 'Ausstehend' }] },
  { key: 'saq_frist', label: 'SAQ-Frist', type: 'date/date' },
  { key: 'score_umwelt', label: 'Umwelt-Score (E)', type: 'number' },
  { key: 'score_soziales', label: 'Sozial-Score (S)', type: 'number' },
  { key: 'score_governance', label: 'Governance-Score (G)', type: 'number' },
  { key: 'score_gesamt', label: 'Gesamt-ESG-Score', type: 'number' },
  { key: 'pruefvermerk', label: 'Prüfvermerk / Kommentar', type: 'string/textarea' },
  { key: 'geprueft_von_vorname', label: 'Geprüft von – Vorname', type: 'string/text' },
  { key: 'geprueft_von_nachname', label: 'Geprüft von – Nachname', type: 'string/text' },
  { key: 'naechste_bewertung', label: 'Nächste Bewertung fällig am', type: 'date/date' },
];
const VORFALLMANAGEMENT_FIELDS = [
  { key: 'incident_bezeichnung', label: 'Vorfallbezeichnung', type: 'string/text' },
  { key: 'incident_typ', label: 'Vorfalltyp', type: 'lookup/select', options: [{ key: 'umwelt', label: 'Umwelt' }, { key: 'sozial', label: 'Soziales' }, { key: 'governance', label: 'Governance' }, { key: 'compliance', label: 'Compliance' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'incident_beschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'incident_datum', label: 'Datum des Vorfalls', type: 'date/date' },
  { key: 'incident_schweregrad', label: 'Schweregrad', type: 'lookup/select', options: [{ key: 'niedrig', label: 'Niedrig' }, { key: 'mittel', label: 'Mittel' }, { key: 'hoch', label: 'Hoch' }] },
  { key: 'incident_betroffene_stakeholder', label: 'Betroffene Stakeholder', type: 'multipleapplookup/select', targetEntity: 'stakeholder_stamm', targetAppId: 'STAKEHOLDER_STAMM', displayField: 'erp_kreditor_id' },
  { key: 'incident_zahlungssperre', label: 'Zahlungssperre aktiv', type: 'bool' },
  { key: 'incident_beschaffungssperre', label: 'Beschaffungssperre aktiv', type: 'bool' },
  { key: 'incident_escalation_level', label: 'Eskalationsstufe', type: 'lookup/select', options: [{ key: 'keine', label: 'Keine' }, { key: 'intern', label: 'Intern' }, { key: 'extern', label: 'Extern' }] },
  { key: 'incident_verantwortlicher_vorname', label: 'Verantwortlicher – Vorname', type: 'string/text' },
  { key: 'incident_verantwortlicher_nachname', label: 'Verantwortlicher – Nachname', type: 'string/text' },
  { key: 'incident_status', label: 'Status', type: 'lookup/select', options: [{ key: 'offen', label: 'Offen' }, { key: 'in_bearbeitung', label: 'In Bearbeitung' }, { key: 'abgeschlossen', label: 'Abgeschlossen' }] },
  { key: 'incident_massnahmen', label: 'Maßnahmen', type: 'string/textarea' },
  { key: 'incident_dokumente', label: 'Dokumente', type: 'file' },
];

const ENTITY_TABS = [
  { key: 'selbstauskunft_(saq)', label: 'Selbstauskunft (SAQ)', pascal: 'SelbstauskunftSaq' },
  { key: 'whistleblowing', label: 'Whistleblowing', pascal: 'Whistleblowing' },
  { key: 'zertifikatsverwaltung', label: 'Zertifikatsverwaltung', pascal: 'Zertifikatsverwaltung' },
  { key: 'risiko_vektor', label: 'Risiko-Vektor', pascal: 'RisikoVektor' },
  { key: 'stakeholder_stamm', label: 'Stakeholder-Stamm', pascal: 'StakeholderStamm' },
  { key: 'maßnahmenplan_(cap)', label: 'Maßnahmenplan (CAP)', pascal: 'MassnahmenplanCap' },
  { key: 'esg_profil', label: 'ESG-Profil', pascal: 'EsgProfil' },
  { key: 'vorfallmanagement', label: 'Vorfallmanagement', pascal: 'Vorfallmanagement' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('selbstauskunft_(saq)');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    'selbstauskunft_(saq)': new Set(),
    'whistleblowing': new Set(),
    'zertifikatsverwaltung': new Set(),
    'risiko_vektor': new Set(),
    'stakeholder_stamm': new Set(),
    'maßnahmenplan_(cap)': new Set(),
    'esg_profil': new Set(),
    'vorfallmanagement': new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    'selbstauskunft_(saq)': {},
    'whistleblowing': {},
    'zertifikatsverwaltung': {},
    'risiko_vektor': {},
    'stakeholder_stamm': {},
    'maßnahmenplan_(cap)': {},
    'esg_profil': {},
    'vorfallmanagement': {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'selbstauskunft_(saq)': return (data as any).selbstauskunftSaq as SelbstauskunftSaq[] ?? [];
      case 'whistleblowing': return (data as any).whistleblowing as Whistleblowing[] ?? [];
      case 'zertifikatsverwaltung': return (data as any).zertifikatsverwaltung as Zertifikatsverwaltung[] ?? [];
      case 'risiko_vektor': return (data as any).risikoVektor as RisikoVektor[] ?? [];
      case 'stakeholder_stamm': return (data as any).stakeholderStamm as StakeholderStamm[] ?? [];
      case 'maßnahmenplan_(cap)': return (data as any).massnahmenplanCap as MassnahmenplanCap[] ?? [];
      case 'esg_profil': return (data as any).esgProfil as EsgProfil[] ?? [];
      case 'vorfallmanagement': return (data as any).vorfallmanagement as Vorfallmanagement[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'selbstauskunft_(saq)':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        break;
      case 'whistleblowing':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        break;
      case 'zertifikatsverwaltung':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        break;
      case 'risiko_vektor':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        break;
      case 'maßnahmenplan_(cap)':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        lists.risiko_vektorList = (data as any).risikoVektor ?? [];
        break;
      case 'esg_profil':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        break;
      case 'vorfallmanagement':
        lists.stakeholder_stammList = (data as any).stakeholderStamm ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'selbstauskunft_(saq)' && fieldKey === 'saq_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    if (entity === 'whistleblowing' && fieldKey === 'whistle_betroffene_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    if (entity === 'zertifikatsverwaltung' && fieldKey === 'zert_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    if (entity === 'risiko_vektor' && fieldKey === 'risiko_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    if (entity === 'maßnahmenplan_(cap)' && fieldKey === 'cap_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    if (entity === 'maßnahmenplan_(cap)' && fieldKey === 'cap_risikovektor') {
      const match = (lists.risiko_vektorList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.branchenrisiko_quelle ?? '—';
    }
    if (entity === 'esg_profil' && fieldKey === 'esg_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    if (entity === 'vorfallmanagement' && fieldKey === 'incident_betroffene_stakeholder') {
      const match = (lists.stakeholder_stammList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.erp_kreditor_id ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'selbstauskunft_(saq)': return SELBSTAUSKUNFTSAQ_FIELDS;
      case 'whistleblowing': return WHISTLEBLOWING_FIELDS;
      case 'zertifikatsverwaltung': return ZERTIFIKATSVERWALTUNG_FIELDS;
      case 'risiko_vektor': return RISIKOVEKTOR_FIELDS;
      case 'stakeholder_stamm': return STAKEHOLDERSTAMM_FIELDS;
      case 'maßnahmenplan_(cap)': return MASSNAHMENPLANCAP_FIELDS;
      case 'esg_profil': return ESGPROFIL_FIELDS;
      case 'vorfallmanagement': return VORFALLMANAGEMENT_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'selbstauskunft_(saq)': return {
        create: (fields: any) => LivingAppsService.createSelbstauskunftSaqEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateSelbstauskunftSaqEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteSelbstauskunftSaqEntry(id),
      };
      case 'whistleblowing': return {
        create: (fields: any) => LivingAppsService.createWhistleblowingEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWhistleblowingEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWhistleblowingEntry(id),
      };
      case 'zertifikatsverwaltung': return {
        create: (fields: any) => LivingAppsService.createZertifikatsverwaltungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateZertifikatsverwaltungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteZertifikatsverwaltungEntry(id),
      };
      case 'risiko_vektor': return {
        create: (fields: any) => LivingAppsService.createRisikoVektorEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateRisikoVektorEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteRisikoVektorEntry(id),
      };
      case 'stakeholder_stamm': return {
        create: (fields: any) => LivingAppsService.createStakeholderStammEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateStakeholderStammEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteStakeholderStammEntry(id),
      };
      case 'maßnahmenplan_(cap)': return {
        create: (fields: any) => LivingAppsService.createMassnahmenplanCapEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateMassnahmenplanCapEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteMassnahmenplanCapEntry(id),
      };
      case 'esg_profil': return {
        create: (fields: any) => LivingAppsService.createEsgProfilEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateEsgProfilEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteEsgProfilEntry(id),
      };
      case 'vorfallmanagement': return {
        create: (fields: any) => LivingAppsService.createVorfallmanagementEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateVorfallmanagementEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteVorfallmanagementEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <IconFilter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <IconPencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <IconCopy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <IconTrash className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <IconX className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key} className="text-muted-foreground">{fmtDate(val)}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'selbstauskunft_(saq)' || dialogState?.entity === 'selbstauskunft_(saq)') && (
        <SelbstauskunftSaqDialog
          open={createEntity === 'selbstauskunft_(saq)' || dialogState?.entity === 'selbstauskunft_(saq)'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'selbstauskunft_(saq)' ? handleUpdate : (fields: any) => handleCreate('selbstauskunft_(saq)', fields)}
          defaultValues={dialogState?.entity === 'selbstauskunft_(saq)' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['SelbstauskunftSaq']}
          enablePhotoLocation={AI_PHOTO_LOCATION['SelbstauskunftSaq']}
        />
      )}
      {(createEntity === 'whistleblowing' || dialogState?.entity === 'whistleblowing') && (
        <WhistleblowingDialog
          open={createEntity === 'whistleblowing' || dialogState?.entity === 'whistleblowing'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'whistleblowing' ? handleUpdate : (fields: any) => handleCreate('whistleblowing', fields)}
          defaultValues={dialogState?.entity === 'whistleblowing' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Whistleblowing']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Whistleblowing']}
        />
      )}
      {(createEntity === 'zertifikatsverwaltung' || dialogState?.entity === 'zertifikatsverwaltung') && (
        <ZertifikatsverwaltungDialog
          open={createEntity === 'zertifikatsverwaltung' || dialogState?.entity === 'zertifikatsverwaltung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'zertifikatsverwaltung' ? handleUpdate : (fields: any) => handleCreate('zertifikatsverwaltung', fields)}
          defaultValues={dialogState?.entity === 'zertifikatsverwaltung' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Zertifikatsverwaltung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Zertifikatsverwaltung']}
        />
      )}
      {(createEntity === 'risiko_vektor' || dialogState?.entity === 'risiko_vektor') && (
        <RisikoVektorDialog
          open={createEntity === 'risiko_vektor' || dialogState?.entity === 'risiko_vektor'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'risiko_vektor' ? handleUpdate : (fields: any) => handleCreate('risiko_vektor', fields)}
          defaultValues={dialogState?.entity === 'risiko_vektor' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['RisikoVektor']}
          enablePhotoLocation={AI_PHOTO_LOCATION['RisikoVektor']}
        />
      )}
      {(createEntity === 'stakeholder_stamm' || dialogState?.entity === 'stakeholder_stamm') && (
        <StakeholderStammDialog
          open={createEntity === 'stakeholder_stamm' || dialogState?.entity === 'stakeholder_stamm'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'stakeholder_stamm' ? handleUpdate : (fields: any) => handleCreate('stakeholder_stamm', fields)}
          defaultValues={dialogState?.entity === 'stakeholder_stamm' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['StakeholderStamm']}
          enablePhotoLocation={AI_PHOTO_LOCATION['StakeholderStamm']}
        />
      )}
      {(createEntity === 'maßnahmenplan_(cap)' || dialogState?.entity === 'maßnahmenplan_(cap)') && (
        <MassnahmenplanCapDialog
          open={createEntity === 'maßnahmenplan_(cap)' || dialogState?.entity === 'maßnahmenplan_(cap)'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'maßnahmenplan_(cap)' ? handleUpdate : (fields: any) => handleCreate('maßnahmenplan_(cap)', fields)}
          defaultValues={dialogState?.entity === 'maßnahmenplan_(cap)' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          risiko_vektorList={(data as any).risikoVektor ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['MassnahmenplanCap']}
          enablePhotoLocation={AI_PHOTO_LOCATION['MassnahmenplanCap']}
        />
      )}
      {(createEntity === 'esg_profil' || dialogState?.entity === 'esg_profil') && (
        <EsgProfilDialog
          open={createEntity === 'esg_profil' || dialogState?.entity === 'esg_profil'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'esg_profil' ? handleUpdate : (fields: any) => handleCreate('esg_profil', fields)}
          defaultValues={dialogState?.entity === 'esg_profil' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['EsgProfil']}
          enablePhotoLocation={AI_PHOTO_LOCATION['EsgProfil']}
        />
      )}
      {(createEntity === 'vorfallmanagement' || dialogState?.entity === 'vorfallmanagement') && (
        <VorfallmanagementDialog
          open={createEntity === 'vorfallmanagement' || dialogState?.entity === 'vorfallmanagement'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'vorfallmanagement' ? handleUpdate : (fields: any) => handleCreate('vorfallmanagement', fields)}
          defaultValues={dialogState?.entity === 'vorfallmanagement' ? dialogState.record?.fields : undefined}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Vorfallmanagement']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Vorfallmanagement']}
        />
      )}
      {viewState?.entity === 'selbstauskunft_(saq)' && (
        <SelbstauskunftSaqViewDialog
          open={viewState?.entity === 'selbstauskunft_(saq)'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'selbstauskunft_(saq)', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
        />
      )}
      {viewState?.entity === 'whistleblowing' && (
        <WhistleblowingViewDialog
          open={viewState?.entity === 'whistleblowing'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'whistleblowing', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
        />
      )}
      {viewState?.entity === 'zertifikatsverwaltung' && (
        <ZertifikatsverwaltungViewDialog
          open={viewState?.entity === 'zertifikatsverwaltung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'zertifikatsverwaltung', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
        />
      )}
      {viewState?.entity === 'risiko_vektor' && (
        <RisikoVektorViewDialog
          open={viewState?.entity === 'risiko_vektor'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'risiko_vektor', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
        />
      )}
      {viewState?.entity === 'stakeholder_stamm' && (
        <StakeholderStammViewDialog
          open={viewState?.entity === 'stakeholder_stamm'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'stakeholder_stamm', record: r }); }}
        />
      )}
      {viewState?.entity === 'maßnahmenplan_(cap)' && (
        <MassnahmenplanCapViewDialog
          open={viewState?.entity === 'maßnahmenplan_(cap)'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'maßnahmenplan_(cap)', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
          risiko_vektorList={(data as any).risikoVektor ?? []}
        />
      )}
      {viewState?.entity === 'esg_profil' && (
        <EsgProfilViewDialog
          open={viewState?.entity === 'esg_profil'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'esg_profil', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
        />
      )}
      {viewState?.entity === 'vorfallmanagement' && (
        <VorfallmanagementViewDialog
          open={viewState?.entity === 'vorfallmanagement'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'vorfallmanagement', record: r }); }}
          stakeholder_stammList={(data as any).stakeholderStamm ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}