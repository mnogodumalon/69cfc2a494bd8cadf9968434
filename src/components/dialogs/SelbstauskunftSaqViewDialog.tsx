import type { SelbstauskunftSaq, StakeholderStamm } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface SelbstauskunftSaqViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: SelbstauskunftSaq | null;
  onEdit: (record: SelbstauskunftSaq) => void;
  stakeholder_stammList: StakeholderStamm[];
}

export function SelbstauskunftSaqViewDialog({ open, onClose, record, onEdit, stakeholder_stammList }: SelbstauskunftSaqViewDialogProps) {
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
          <DialogTitle>Selbstauskunft (SAQ) anzeigen</DialogTitle>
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
            <p className="text-sm">{getStakeholderStammDisplayName(record.fields.saq_stakeholder)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Fragebogen-Typ / Branche</Label>
            <Badge variant="secondary">{record.fields.saq_fragebogen_typ?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bewertungsperiode</Label>
            <p className="text-sm">{record.fields.saq_bewertungsperiode ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Versanddatum</Label>
            <p className="text-sm">{formatDate(record.fields.saq_versanddatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Antwortdatum</Label>
            <p className="text-sm">{formatDate(record.fields.saq_antwortdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Wurden in den letzten 12 Monaten Umweltverstöße festgestellt?</Label>
            <Badge variant="secondary">{record.fields.saq_frage_1?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Existiert ein zertifiziertes Umweltmanagementsystem?</Label>
            <Badge variant="secondary">{record.fields.saq_frage_2?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gab es in den letzten 12 Monaten Arbeitsunfälle mit Ausfallzeit?</Label>
            <Badge variant="secondary">{record.fields.saq_frage_3?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Eskalations-Flag (kritische Antwort)</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.saq_escalation_flag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.saq_escalation_flag ? 'Ja' : 'Nein'}
            </span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Eskalationsgrund</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.saq_escalation_reason ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gesamtstatus der Selbstauskunft</Label>
            <Badge variant="secondary">{record.fields.saq_gesamtstatus?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kommentar</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.saq_kommentar ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}