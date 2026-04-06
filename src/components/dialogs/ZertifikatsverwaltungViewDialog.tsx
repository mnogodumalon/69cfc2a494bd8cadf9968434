import type { Zertifikatsverwaltung, StakeholderStamm } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface ZertifikatsverwaltungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Zertifikatsverwaltung | null;
  onEdit: (record: Zertifikatsverwaltung) => void;
  stakeholder_stammList: StakeholderStamm[];
}

export function ZertifikatsverwaltungViewDialog({ open, onClose, record, onEdit, stakeholder_stammList }: ZertifikatsverwaltungViewDialogProps) {
  function getStakeholderStammDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return stakeholder_stammList.find(r => r.record_id === id)?.fields.erp_kreditor_id ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Zertifikatsverwaltung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Stakeholder</Label>
            <p className="text-sm">{getStakeholderStammDisplayName(record.fields.zert_stakeholder)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zertifikatstyp</Label>
            <Badge variant="secondary">{record.fields.zertifikat_typ?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zertifikats-ID / Nummer</Label>
            <p className="text-sm">{record.fields.zertifikat_id ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ausstellende Organisation</Label>
            <p className="text-sm">{record.fields.ausstellende_organisation ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ausstellungsdatum</Label>
            <p className="text-sm">{formatDate(record.fields.ausstellungsdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ablaufdatum</Label>
            <p className="text-sm">{formatDate(record.fields.ablaufdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zertifikat (PDF-Upload)</Label>
            {record.fields.zertifikat_dokument ? (
              <div className="relative w-full rounded-lg bg-muted overflow-hidden border">
                <img src={record.fields.zertifikat_dokument} alt="" className="w-full h-auto object-contain" />
              </div>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Verifizierungsstatus</Label>
            <Badge variant="secondary">{record.fields.verifizierungsstatus?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">OCR-Prüfung: Namensabgleich</Label>
            <Badge variant="secondary">{record.fields.ocr_namensabgleich?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">OCR-Prüfung: Siegelverifizierung</Label>
            <Badge variant="secondary">{record.fields.ocr_siegel?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">OCR-Prüfbemerkung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.ocr_bemerkung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Allgemeine Bemerkung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.zert_bemerkung ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}