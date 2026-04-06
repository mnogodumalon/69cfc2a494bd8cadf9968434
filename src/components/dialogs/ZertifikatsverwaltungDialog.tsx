import { useState, useEffect, useRef, useCallback } from 'react';
import type { Zertifikatsverwaltung, StakeholderStamm } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, uploadFile, getUserProfile } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconCamera, IconCircleCheck, IconFileText, IconLoader2, IconPhotoPlus, IconSparkles, IconUpload, IconX } from '@tabler/icons-react';
import { fileToDataUri, extractFromPhoto, extractPhotoMeta, reverseGeocode, dataUriToBlob } from '@/lib/ai';
import { lookupKey } from '@/lib/formatters';

interface ZertifikatsverwaltungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Zertifikatsverwaltung['fields']) => Promise<void>;
  defaultValues?: Zertifikatsverwaltung['fields'];
  stakeholder_stammList: StakeholderStamm[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function ZertifikatsverwaltungDialog({ open, onClose, onSubmit, defaultValues, stakeholder_stammList, enablePhotoScan = true, enablePhotoLocation = true }: ZertifikatsverwaltungDialogProps) {
  const [fields, setFields] = useState<Partial<Zertifikatsverwaltung['fields']>>({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [usePersonalInfo, setUsePersonalInfo] = useState(() => {
    try { return localStorage.getItem('ai-use-personal-info') === 'true'; } catch { return false; }
  });
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setFields(defaultValues ?? {});
      setPreview(null);
      setScanSuccess(false);
    }
  }, [open, defaultValues]);
  useEffect(() => {
    try { localStorage.setItem('ai-use-personal-info', String(usePersonalInfo)); } catch {}
  }, [usePersonalInfo]);
  async function handleShowProfileInfo() {
    if (showProfileInfo) { setShowProfileInfo(false); return; }
    setProfileLoading(true);
    try {
      const p = await getUserProfile();
      setProfileData(p);
    } catch {
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      setShowProfileInfo(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const clean = cleanFieldsForApi({ ...fields }, 'zertifikatsverwaltung');
      await onSubmit(clean as Zertifikatsverwaltung['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    setScanSuccess(false);
    try {
      const [uri, meta] = await Promise.all([fileToDataUri(file), extractPhotoMeta(file)]);
      if (file.type.startsWith('image/')) setPreview(uri);
      const gps = enablePhotoLocation ? meta?.gps ?? null : null;
      const parts: string[] = [];
      let geoAddr = '';
      if (gps) {
        geoAddr = await reverseGeocode(gps.latitude, gps.longitude);
        parts.push(`Location coordinates: ${gps.latitude}, ${gps.longitude}`);
        if (geoAddr) parts.push(`Reverse-geocoded address: ${geoAddr}`);
      }
      if (meta?.dateTime) {
        parts.push(`Date taken: ${meta.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')}`);
      }
      const contextParts: string[] = [];
      if (parts.length) {
        contextParts.push(`<photo-metadata>\nThe following metadata was extracted from the photo\'s EXIF data:\n${parts.join('\n')}\n</photo-metadata>`);
      }
      contextParts.push(`<available-records field="zert_stakeholder" entity="Stakeholder-Stamm">\n${JSON.stringify(stakeholder_stammList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "zert_stakeholder": string | null, // Display name from Stakeholder-Stamm (see <available-records>)\n  "zertifikat_typ": LookupValue | null, // Zertifikatstyp (select one key: "iso_14001" | "iso_45001" | "iso_9001" | "sa8000" | "ecovadis" | "fsc" | "rspo" | "fairtrade" | "eudr" | "coc" | "sonstiges") mapping: iso_14001=ISO 14001 (Umweltmanagement), iso_45001=ISO 45001 (Arbeitssicherheit), iso_9001=ISO 9001 (Qualitätsmanagement), sa8000=SA8000 (Sozialstandards), ecovadis=EcoVadis-Bewertung, fsc=FSC (Forstzertifizierung), rspo=RSPO (Palmöl), fairtrade=Fairtrade, eudr=EUDR-Konformitätserklärung, coc=Code of Conduct Bestätigung, sonstiges=Sonstiges\n  "zertifikat_id": string | null, // Zertifikats-ID / Nummer\n  "ausstellende_organisation": string | null, // Ausstellende Organisation\n  "ausstellungsdatum": string | null, // YYYY-MM-DD\n  "ablaufdatum": string | null, // YYYY-MM-DD\n  "verifizierungsstatus": LookupValue | null, // Verifizierungsstatus (select one key: "ausstehend" | "in_pruefung" | "verifiziert" | "abgelehnt" | "abgelaufen") mapping: ausstehend=Ausstehend, in_pruefung=In Prüfung, verifiziert=Verifiziert, abgelehnt=Abgelehnt, abgelaufen=Abgelaufen\n  "ocr_namensabgleich": LookupValue | null, // OCR-Prüfung: Namensabgleich (select one key: "uebereinstimmung" | "abweichung" | "nicht_geprueft") mapping: uebereinstimmung=Übereinstimmung, abweichung=Abweichung festgestellt, nicht_geprueft=Nicht geprüft\n  "ocr_siegel": LookupValue | null, // OCR-Prüfung: Siegelverifizierung (select one key: "echt" | "zweifelhaft" | "nicht_geprueft") mapping: echt=Siegel echt, zweifelhaft=Siegel zweifelhaft, nicht_geprueft=Nicht geprüft\n  "ocr_bemerkung": string | null, // OCR-Prüfbemerkung\n  "zert_bemerkung": string | null, // Allgemeine Bemerkung\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema, photoContext, DIALOG_INTENT);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["zert_stakeholder"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const zert_stakeholderName = raw['zert_stakeholder'] as string | null;
        if (zert_stakeholderName) {
          const zert_stakeholderMatch = stakeholder_stammList.find(r => matchName(zert_stakeholderName!, [String(r.fields.erp_kreditor_id ?? '')]));
          if (zert_stakeholderMatch) merged['zert_stakeholder'] = createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, zert_stakeholderMatch.record_id);
        }
        return merged as Partial<Zertifikatsverwaltung['fields']>;
      });
      // Upload scanned file to file fields
      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        try {
          const blob = dataUriToBlob(uri);
          const fileUrl = await uploadFile(blob, file.name);
          setFields(prev => ({ ...prev, zertifikat_dokument: fileUrl }));
        } catch (uploadErr) {
          console.error('File upload failed:', uploadErr);
        }
      }
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error('Scan fehlgeschlagen:', err);
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handlePhotoScan(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handlePhotoScan(file);
    }
  }, []);

  const DIALOG_INTENT = defaultValues ? 'Zertifikatsverwaltung bearbeiten' : 'Zertifikatsverwaltung hinzufügen';

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{DIALOG_INTENT}</DialogTitle>
        </DialogHeader>

        {enablePhotoScan && (
          <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 font-medium">
                <IconSparkles className="h-4 w-4 text-primary" />
                KI-Assistent
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Versteht deine Fotos / Dokumente und füllt alles für dich aus</p>
            </div>
            <div className="flex items-start gap-2 pl-0.5">
              <Checkbox
                id="ai-use-personal-info"
                checked={usePersonalInfo}
                onCheckedChange={(v) => setUsePersonalInfo(!!v)}
                className="mt-0.5"
              />
              <span className="text-xs text-muted-foreground leading-snug">
                <Label htmlFor="ai-use-personal-info" className="text-xs font-normal text-muted-foreground cursor-pointer inline">
                  KI-Assistent darf zusätzlich Informationen zu meiner Person verwenden
                </Label>
                {' '}
                <button type="button" onClick={handleShowProfileInfo} className="text-xs text-primary hover:underline whitespace-nowrap">
                  {profileLoading ? 'Lade...' : '(mehr Infos)'}
                </button>
              </span>
            </div>
            {showProfileInfo && (
              <div className="rounded-md border bg-muted/50 p-2 text-xs max-h-40 overflow-y-auto">
                <p className="font-medium mb-1">Folgende Infos über dich können von der KI genutzt werden:</p>
                {profileData ? Object.values(profileData).map((v, i) => (
                  <span key={i}>{i > 0 && ", "}{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                )) : (
                  <span className="text-muted-foreground">Profil konnte nicht geladen werden</span>
                )}
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-green-500/40 bg-green-50/50 dark:bg-green-950/20'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <IconLoader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">KI analysiert...</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Felder werden automatisch ausgefüllt</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <IconCircleCheck className="h-7 w-7 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Felder ausgefüllt!</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Prüfe die Werte und passe sie ggf. an</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <IconPhotoPlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">Foto oder Dokument hierher ziehen oder auswählen</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center"
                    >
                      <IconX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <IconCamera className="h-3.5 w-3.5 mr-1.5" />Kamera
              </Button>
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <IconUpload className="h-3.5 w-3.5 mr-1.5" />Foto wählen
              </Button>
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <IconFileText className="h-3.5 w-3.5 mr-1.5" />Dokument
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="zert_stakeholder">Stakeholder</Label>
            <Select
              value={extractRecordId(fields.zert_stakeholder) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, zert_stakeholder: v === 'none' ? undefined : createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, v) }))}
            >
              <SelectTrigger id="zert_stakeholder"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {stakeholder_stammList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.erp_kreditor_id ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="zertifikat_typ">Zertifikatstyp</Label>
            <Select
              value={lookupKey(fields.zertifikat_typ) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, zertifikat_typ: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="zertifikat_typ"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="iso_14001">ISO 14001 (Umweltmanagement)</SelectItem>
                <SelectItem value="iso_45001">ISO 45001 (Arbeitssicherheit)</SelectItem>
                <SelectItem value="iso_9001">ISO 9001 (Qualitätsmanagement)</SelectItem>
                <SelectItem value="sa8000">SA8000 (Sozialstandards)</SelectItem>
                <SelectItem value="ecovadis">EcoVadis-Bewertung</SelectItem>
                <SelectItem value="fsc">FSC (Forstzertifizierung)</SelectItem>
                <SelectItem value="rspo">RSPO (Palmöl)</SelectItem>
                <SelectItem value="fairtrade">Fairtrade</SelectItem>
                <SelectItem value="eudr">EUDR-Konformitätserklärung</SelectItem>
                <SelectItem value="coc">Code of Conduct Bestätigung</SelectItem>
                <SelectItem value="sonstiges">Sonstiges</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="zertifikat_id">Zertifikats-ID / Nummer</Label>
            <Input
              id="zertifikat_id"
              value={fields.zertifikat_id ?? ''}
              onChange={e => setFields(f => ({ ...f, zertifikat_id: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausstellende_organisation">Ausstellende Organisation</Label>
            <Input
              id="ausstellende_organisation"
              value={fields.ausstellende_organisation ?? ''}
              onChange={e => setFields(f => ({ ...f, ausstellende_organisation: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausstellungsdatum">Ausstellungsdatum</Label>
            <Input
              id="ausstellungsdatum"
              type="date"
              value={fields.ausstellungsdatum ?? ''}
              onChange={e => setFields(f => ({ ...f, ausstellungsdatum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ablaufdatum">Ablaufdatum</Label>
            <Input
              id="ablaufdatum"
              type="date"
              value={fields.ablaufdatum ?? ''}
              onChange={e => setFields(f => ({ ...f, ablaufdatum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zertifikat_dokument">Zertifikat (PDF-Upload)</Label>
            {fields.zertifikat_dokument ? (
              <div className="flex items-center gap-3 rounded-lg border p-2">
                <div className="relative h-14 w-14 shrink-0 rounded-md bg-muted overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <IconFileText size={20} className="text-muted-foreground" />
                  </div>
                  <img
                    src={fields.zertifikat_dokument}
                    alt=""
                    className="relative h-full w-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate text-foreground">{fields.zertifikat_dokument.split("/").pop()}</p>
                  <div className="flex gap-2 mt-1">
                    <label
                      className="text-xs text-primary hover:underline cursor-pointer"
                    >
                      Ändern
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const fileUrl = await uploadFile(file, file.name);
                            setFields(f => ({ ...f, zertifikat_dokument: fileUrl }));
                          } catch (err) { console.error('Upload failed:', err); }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => setFields(f => ({ ...f, zertifikat_dokument: undefined }))}
                    >
                      Entfernen
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <label
                className="flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-muted-foreground/25 p-4 cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors"
              >
                <IconUpload size={20} className="text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Datei hochladen</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const fileUrl = await uploadFile(file, file.name);
                      setFields(f => ({ ...f, zertifikat_dokument: fileUrl }));
                    } catch (err) { console.error('Upload failed:', err); }
                  }}
                />
              </label>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="verifizierungsstatus">Verifizierungsstatus</Label>
            <Select
              value={lookupKey(fields.verifizierungsstatus) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, verifizierungsstatus: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="verifizierungsstatus"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="ausstehend">Ausstehend</SelectItem>
                <SelectItem value="in_pruefung">In Prüfung</SelectItem>
                <SelectItem value="verifiziert">Verifiziert</SelectItem>
                <SelectItem value="abgelehnt">Abgelehnt</SelectItem>
                <SelectItem value="abgelaufen">Abgelaufen</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ocr_namensabgleich">OCR-Prüfung: Namensabgleich</Label>
            <Select
              value={lookupKey(fields.ocr_namensabgleich) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, ocr_namensabgleich: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="ocr_namensabgleich"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="uebereinstimmung">Übereinstimmung</SelectItem>
                <SelectItem value="abweichung">Abweichung festgestellt</SelectItem>
                <SelectItem value="nicht_geprueft">Nicht geprüft</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ocr_siegel">OCR-Prüfung: Siegelverifizierung</Label>
            <Select
              value={lookupKey(fields.ocr_siegel) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, ocr_siegel: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="ocr_siegel"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="echt">Siegel echt</SelectItem>
                <SelectItem value="zweifelhaft">Siegel zweifelhaft</SelectItem>
                <SelectItem value="nicht_geprueft">Nicht geprüft</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ocr_bemerkung">OCR-Prüfbemerkung</Label>
            <Textarea
              id="ocr_bemerkung"
              value={fields.ocr_bemerkung ?? ''}
              onChange={e => setFields(f => ({ ...f, ocr_bemerkung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zert_bemerkung">Allgemeine Bemerkung</Label>
            <Textarea
              id="zert_bemerkung"
              value={fields.zert_bemerkung ?? ''}
              onChange={e => setFields(f => ({ ...f, zert_bemerkung: e.target.value }))}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Speichern...' : defaultValues ? 'Speichern' : 'Erstellen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}