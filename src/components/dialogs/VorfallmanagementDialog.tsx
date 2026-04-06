import { useState, useEffect, useRef, useCallback } from 'react';
import type { Vorfallmanagement, StakeholderStamm } from '@/types/app';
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

interface VorfallmanagementDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Vorfallmanagement['fields']) => Promise<void>;
  defaultValues?: Vorfallmanagement['fields'];
  stakeholder_stammList: StakeholderStamm[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function VorfallmanagementDialog({ open, onClose, onSubmit, defaultValues, stakeholder_stammList, enablePhotoScan = true, enablePhotoLocation = true }: VorfallmanagementDialogProps) {
  const [fields, setFields] = useState<Partial<Vorfallmanagement['fields']>>({});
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
      const clean = cleanFieldsForApi({ ...fields }, 'vorfallmanagement');
      await onSubmit(clean as Vorfallmanagement['fields']);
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
      contextParts.push(`<available-records field="incident_betroffene_stakeholder" entity="Stakeholder-Stamm">\n${JSON.stringify(stakeholder_stammList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "incident_bezeichnung": string | null, // Vorfallbezeichnung\n  "incident_typ": LookupValue | null, // Vorfalltyp (select one key: "umwelt" | "sozial" | "governance" | "compliance" | "sonstiges") mapping: umwelt=Umwelt, sozial=Soziales, governance=Governance, compliance=Compliance, sonstiges=Sonstiges\n  "incident_beschreibung": string | null, // Beschreibung\n  "incident_datum": string | null, // YYYY-MM-DD\n  "incident_schweregrad": LookupValue | null, // Schweregrad (select one key: "niedrig" | "mittel" | "hoch") mapping: niedrig=Niedrig, mittel=Mittel, hoch=Hoch\n  "incident_betroffene_stakeholder": string | null, // Display name from Stakeholder-Stamm (see <available-records>)\n  "incident_zahlungssperre": boolean | null, // Zahlungssperre aktiv\n  "incident_beschaffungssperre": boolean | null, // Beschaffungssperre aktiv\n  "incident_escalation_level": LookupValue | null, // Eskalationsstufe (select one key: "keine" | "intern" | "extern") mapping: keine=Keine, intern=Intern, extern=Extern\n  "incident_verantwortlicher_vorname": string | null, // Verantwortlicher – Vorname\n  "incident_verantwortlicher_nachname": string | null, // Verantwortlicher – Nachname\n  "incident_status": LookupValue | null, // Status (select one key: "offen" | "in_bearbeitung" | "abgeschlossen") mapping: offen=Offen, in_bearbeitung=In Bearbeitung, abgeschlossen=Abgeschlossen\n  "incident_massnahmen": string | null, // Maßnahmen\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema, photoContext, DIALOG_INTENT);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["incident_betroffene_stakeholder"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const incident_betroffene_stakeholderName = raw['incident_betroffene_stakeholder'] as string | null;
        if (incident_betroffene_stakeholderName) {
          const incident_betroffene_stakeholderMatch = stakeholder_stammList.find(r => matchName(incident_betroffene_stakeholderName!, [String(r.fields.erp_kreditor_id ?? '')]));
          if (incident_betroffene_stakeholderMatch) merged['incident_betroffene_stakeholder'] = createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, incident_betroffene_stakeholderMatch.record_id);
        }
        return merged as Partial<Vorfallmanagement['fields']>;
      });
      // Upload scanned file to file fields
      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        try {
          const blob = dataUriToBlob(uri);
          const fileUrl = await uploadFile(blob, file.name);
          setFields(prev => ({ ...prev, incident_dokumente: fileUrl }));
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

  const DIALOG_INTENT = defaultValues ? 'Vorfallmanagement bearbeiten' : 'Vorfallmanagement hinzufügen';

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
            <Label htmlFor="incident_bezeichnung">Vorfallbezeichnung</Label>
            <Input
              id="incident_bezeichnung"
              value={fields.incident_bezeichnung ?? ''}
              onChange={e => setFields(f => ({ ...f, incident_bezeichnung: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_typ">Vorfalltyp</Label>
            <Select
              value={lookupKey(fields.incident_typ) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, incident_typ: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="incident_typ"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="umwelt">Umwelt</SelectItem>
                <SelectItem value="sozial">Soziales</SelectItem>
                <SelectItem value="governance">Governance</SelectItem>
                <SelectItem value="compliance">Compliance</SelectItem>
                <SelectItem value="sonstiges">Sonstiges</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_beschreibung">Beschreibung</Label>
            <Textarea
              id="incident_beschreibung"
              value={fields.incident_beschreibung ?? ''}
              onChange={e => setFields(f => ({ ...f, incident_beschreibung: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_datum">Datum des Vorfalls</Label>
            <Input
              id="incident_datum"
              type="date"
              value={fields.incident_datum ?? ''}
              onChange={e => setFields(f => ({ ...f, incident_datum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_schweregrad">Schweregrad</Label>
            <Select
              value={lookupKey(fields.incident_schweregrad) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, incident_schweregrad: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="incident_schweregrad"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="niedrig">Niedrig</SelectItem>
                <SelectItem value="mittel">Mittel</SelectItem>
                <SelectItem value="hoch">Hoch</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_betroffene_stakeholder">Betroffene Stakeholder</Label>
            <Select
              value={extractRecordId(fields.incident_betroffene_stakeholder) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, incident_betroffene_stakeholder: v === 'none' ? undefined : createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, v) }))}
            >
              <SelectTrigger id="incident_betroffene_stakeholder"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
            <Label htmlFor="incident_zahlungssperre">Zahlungssperre aktiv</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="incident_zahlungssperre"
                checked={!!fields.incident_zahlungssperre}
                onCheckedChange={(v) => setFields(f => ({ ...f, incident_zahlungssperre: !!v }))}
              />
              <Label htmlFor="incident_zahlungssperre" className="font-normal">Zahlungssperre aktiv</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_beschaffungssperre">Beschaffungssperre aktiv</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="incident_beschaffungssperre"
                checked={!!fields.incident_beschaffungssperre}
                onCheckedChange={(v) => setFields(f => ({ ...f, incident_beschaffungssperre: !!v }))}
              />
              <Label htmlFor="incident_beschaffungssperre" className="font-normal">Beschaffungssperre aktiv</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_escalation_level">Eskalationsstufe</Label>
            <Select
              value={lookupKey(fields.incident_escalation_level) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, incident_escalation_level: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="incident_escalation_level"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="keine">Keine</SelectItem>
                <SelectItem value="intern">Intern</SelectItem>
                <SelectItem value="extern">Extern</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_verantwortlicher_vorname">Verantwortlicher – Vorname</Label>
            <Input
              id="incident_verantwortlicher_vorname"
              value={fields.incident_verantwortlicher_vorname ?? ''}
              onChange={e => setFields(f => ({ ...f, incident_verantwortlicher_vorname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_verantwortlicher_nachname">Verantwortlicher – Nachname</Label>
            <Input
              id="incident_verantwortlicher_nachname"
              value={fields.incident_verantwortlicher_nachname ?? ''}
              onChange={e => setFields(f => ({ ...f, incident_verantwortlicher_nachname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_status">Status</Label>
            <Select
              value={lookupKey(fields.incident_status) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, incident_status: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="incident_status"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="offen">Offen</SelectItem>
                <SelectItem value="in_bearbeitung">In Bearbeitung</SelectItem>
                <SelectItem value="abgeschlossen">Abgeschlossen</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_massnahmen">Maßnahmen</Label>
            <Textarea
              id="incident_massnahmen"
              value={fields.incident_massnahmen ?? ''}
              onChange={e => setFields(f => ({ ...f, incident_massnahmen: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="incident_dokumente">Dokumente</Label>
            {fields.incident_dokumente ? (
              <div className="flex items-center gap-3 rounded-lg border p-2">
                <div className="relative h-14 w-14 shrink-0 rounded-md bg-muted overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <IconFileText size={20} className="text-muted-foreground" />
                  </div>
                  <img
                    src={fields.incident_dokumente}
                    alt=""
                    className="relative h-full w-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate text-foreground">{fields.incident_dokumente.split("/").pop()}</p>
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
                            setFields(f => ({ ...f, incident_dokumente: fileUrl }));
                          } catch (err) { console.error('Upload failed:', err); }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => setFields(f => ({ ...f, incident_dokumente: undefined }))}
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
                      setFields(f => ({ ...f, incident_dokumente: fileUrl }));
                    } catch (err) { console.error('Upload failed:', err); }
                  }}
                />
              </label>
            )}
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