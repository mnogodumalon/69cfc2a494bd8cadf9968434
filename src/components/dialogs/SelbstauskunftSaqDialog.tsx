import { useState, useEffect, useRef, useCallback } from 'react';
import type { SelbstauskunftSaq, StakeholderStamm } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, getUserProfile } from '@/services/livingAppsService';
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
import { fileToDataUri, extractFromPhoto, extractPhotoMeta, reverseGeocode } from '@/lib/ai';
import { lookupKey } from '@/lib/formatters';

interface SelbstauskunftSaqDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: SelbstauskunftSaq['fields']) => Promise<void>;
  defaultValues?: SelbstauskunftSaq['fields'];
  stakeholder_stammList: StakeholderStamm[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function SelbstauskunftSaqDialog({ open, onClose, onSubmit, defaultValues, stakeholder_stammList, enablePhotoScan = true, enablePhotoLocation = true }: SelbstauskunftSaqDialogProps) {
  const [fields, setFields] = useState<Partial<SelbstauskunftSaq['fields']>>({});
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
      const clean = cleanFieldsForApi({ ...fields }, 'selbstauskunft_(saq)');
      await onSubmit(clean as SelbstauskunftSaq['fields']);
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
      contextParts.push(`<available-records field="saq_stakeholder" entity="Stakeholder-Stamm">\n${JSON.stringify(stakeholder_stammList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "saq_stakeholder": string | null, // Display name from Stakeholder-Stamm (see <available-records>)\n  "saq_fragebogen_typ": LookupValue | null, // Fragebogen-Typ / Branche (select one key: "umwelt" | "sozial" | "governance" | "branchenmix") mapping: umwelt=Umwelt, sozial=Soziales, governance=Governance, branchenmix=Branchenmix\n  "saq_bewertungsperiode": string | null, // Bewertungsperiode\n  "saq_versanddatum": string | null, // YYYY-MM-DD\n  "saq_antwortdatum": string | null, // YYYY-MM-DD\n  "saq_frage_1": LookupValue | null, // Wurden in den letzten 12 Monaten Umweltverstöße festgestellt? (select one key: "ja" | "nein" | "teilweise") mapping: ja=Ja, nein=Nein, teilweise=Teilweise\n  "saq_frage_2": LookupValue | null, // Existiert ein zertifiziertes Umweltmanagementsystem? (select one key: "ja" | "nein" | "teilweise") mapping: ja=Ja, nein=Nein, teilweise=Teilweise\n  "saq_frage_3": LookupValue | null, // Gab es in den letzten 12 Monaten Arbeitsunfälle mit Ausfallzeit? (select one key: "ja" | "nein" | "teilweise") mapping: ja=Ja, nein=Nein, teilweise=Teilweise\n  "saq_escalation_flag": boolean | null, // Eskalations-Flag (kritische Antwort)\n  "saq_escalation_reason": string | null, // Eskalationsgrund\n  "saq_gesamtstatus": LookupValue | null, // Gesamtstatus der Selbstauskunft (select one key: "vollstaendig" | "unvollstaendig" | "kritisch") mapping: vollstaendig=Vollständig, unvollstaendig=Unvollständig, kritisch=Kritisch\n  "saq_kommentar": string | null, // Kommentar\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema, photoContext, DIALOG_INTENT);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["saq_stakeholder"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const saq_stakeholderName = raw['saq_stakeholder'] as string | null;
        if (saq_stakeholderName) {
          const saq_stakeholderMatch = stakeholder_stammList.find(r => matchName(saq_stakeholderName!, [String(r.fields.erp_kreditor_id ?? '')]));
          if (saq_stakeholderMatch) merged['saq_stakeholder'] = createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, saq_stakeholderMatch.record_id);
        }
        return merged as Partial<SelbstauskunftSaq['fields']>;
      });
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

  const DIALOG_INTENT = defaultValues ? 'Selbstauskunft (SAQ) bearbeiten' : 'Selbstauskunft (SAQ) hinzufügen';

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
            <Label htmlFor="saq_stakeholder">Stakeholder</Label>
            <Select
              value={extractRecordId(fields.saq_stakeholder) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, saq_stakeholder: v === 'none' ? undefined : createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, v) }))}
            >
              <SelectTrigger id="saq_stakeholder"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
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
            <Label htmlFor="saq_fragebogen_typ">Fragebogen-Typ / Branche</Label>
            <Select
              value={lookupKey(fields.saq_fragebogen_typ) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, saq_fragebogen_typ: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="saq_fragebogen_typ"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="umwelt">Umwelt</SelectItem>
                <SelectItem value="sozial">Soziales</SelectItem>
                <SelectItem value="governance">Governance</SelectItem>
                <SelectItem value="branchenmix">Branchenmix</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_bewertungsperiode">Bewertungsperiode</Label>
            <Input
              id="saq_bewertungsperiode"
              value={fields.saq_bewertungsperiode ?? ''}
              onChange={e => setFields(f => ({ ...f, saq_bewertungsperiode: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_versanddatum">Versanddatum</Label>
            <Input
              id="saq_versanddatum"
              type="date"
              value={fields.saq_versanddatum ?? ''}
              onChange={e => setFields(f => ({ ...f, saq_versanddatum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_antwortdatum">Antwortdatum</Label>
            <Input
              id="saq_antwortdatum"
              type="date"
              value={fields.saq_antwortdatum ?? ''}
              onChange={e => setFields(f => ({ ...f, saq_antwortdatum: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_frage_1">Wurden in den letzten 12 Monaten Umweltverstöße festgestellt?</Label>
            <Select
              value={lookupKey(fields.saq_frage_1) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, saq_frage_1: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="saq_frage_1"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="ja">Ja</SelectItem>
                <SelectItem value="nein">Nein</SelectItem>
                <SelectItem value="teilweise">Teilweise</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_frage_2">Existiert ein zertifiziertes Umweltmanagementsystem?</Label>
            <Select
              value={lookupKey(fields.saq_frage_2) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, saq_frage_2: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="saq_frage_2"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="ja">Ja</SelectItem>
                <SelectItem value="nein">Nein</SelectItem>
                <SelectItem value="teilweise">Teilweise</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_frage_3">Gab es in den letzten 12 Monaten Arbeitsunfälle mit Ausfallzeit?</Label>
            <Select
              value={lookupKey(fields.saq_frage_3) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, saq_frage_3: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="saq_frage_3"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="ja">Ja</SelectItem>
                <SelectItem value="nein">Nein</SelectItem>
                <SelectItem value="teilweise">Teilweise</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_escalation_flag">Eskalations-Flag (kritische Antwort)</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="saq_escalation_flag"
                checked={!!fields.saq_escalation_flag}
                onCheckedChange={(v) => setFields(f => ({ ...f, saq_escalation_flag: !!v }))}
              />
              <Label htmlFor="saq_escalation_flag" className="font-normal">Eskalations-Flag (kritische Antwort)</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_escalation_reason">Eskalationsgrund</Label>
            <Textarea
              id="saq_escalation_reason"
              value={fields.saq_escalation_reason ?? ''}
              onChange={e => setFields(f => ({ ...f, saq_escalation_reason: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_gesamtstatus">Gesamtstatus der Selbstauskunft</Label>
            <Select
              value={lookupKey(fields.saq_gesamtstatus) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, saq_gesamtstatus: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="saq_gesamtstatus"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="vollstaendig">Vollständig</SelectItem>
                <SelectItem value="unvollstaendig">Unvollständig</SelectItem>
                <SelectItem value="kritisch">Kritisch</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saq_kommentar">Kommentar</Label>
            <Textarea
              id="saq_kommentar"
              value={fields.saq_kommentar ?? ''}
              onChange={e => setFields(f => ({ ...f, saq_kommentar: e.target.value }))}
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