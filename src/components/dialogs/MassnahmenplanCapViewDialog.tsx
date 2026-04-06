import type { MassnahmenplanCap, StakeholderStamm, RisikoVektor } from '@/types/app';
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

interface MassnahmenplanCapViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: MassnahmenplanCap | null;
  onEdit: (record: MassnahmenplanCap) => void;
  stakeholder_stammList: StakeholderStamm[];
  risiko_vektorList: RisikoVektor[];
}

export function MassnahmenplanCapViewDialog({ open, onClose, record, onEdit, stakeholder_stammList, risiko_vektorList }: MassnahmenplanCapViewDialogProps) {
  function getStakeholderStammDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return stakeholder_stammList.find(r => r.record_id === id)?.fields.erp_kreditor_id ?? '—';
  }

  function getRisikoVektorDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return risiko_vektorList.find(r => r.record_id === id)?.fields.branchenrisiko_quelle ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Maßnahmenplan (CAP) anzeigen</DialogTitle>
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
            <p className="text-sm">{getStakeholderStammDisplayName(record.fields.cap_stakeholder)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Risiko-Vektor</Label>
            <p className="text-sm">{getRisikoVektorDisplayName(record.fields.cap_risikovektor)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Maßnahmentitel</Label>
            <p className="text-sm">{record.fields.cap_titel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.cap_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Verantwortlicher – Vorname</Label>
            <p className="text-sm">{record.fields.cap_verantwortlicher_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Verantwortlicher – Nachname</Label>
            <p className="text-sm">{record.fields.cap_verantwortlicher_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Priorität</Label>
            <Badge variant="secondary">{record.fields.cap_prioritaet?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Badge variant="secondary">{record.fields.cap_status?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Deadline</Label>
            <p className="text-sm">{formatDate(record.fields.cap_deadline)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Umsetzungsdatum</Label>
            <p className="text-sm">{formatDate(record.fields.cap_umsetzungsdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beweisdokument</Label>
            {record.fields.cap_beweisdokument ? (
              <div className="relative w-full rounded-lg bg-muted overflow-hidden border">
                <img src={record.fields.cap_beweisdokument} alt="" className="w-full h-auto object-contain" />
              </div>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kommentar</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.cap_kommentar ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}