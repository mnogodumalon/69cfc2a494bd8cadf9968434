import type { RisikoVektor, StakeholderStamm } from '@/types/app';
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

interface RisikoVektorViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: RisikoVektor | null;
  onEdit: (record: RisikoVektor) => void;
  stakeholder_stammList: StakeholderStamm[];
}

export function RisikoVektorViewDialog({ open, onClose, record, onEdit, stakeholder_stammList }: RisikoVektorViewDialogProps) {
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
          <DialogTitle>Risiko-Vektor anzeigen</DialogTitle>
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
            <p className="text-sm">{getStakeholderStammDisplayName(record.fields.risiko_stakeholder)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bewertungsdatum</Label>
            <p className="text-sm">{formatDate(record.fields.bewertungsdatum_risiko)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">ITUC Global Rights Index Score (1–5+)</Label>
            <p className="text-sm">{record.fields.ituc_score ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Transparency International CPI Score (0–100)</Label>
            <p className="text-sm">{record.fields.transparency_score ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Politische Stabilität</Label>
            <Badge variant="secondary">{record.fields.politische_stabilitaet?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Klimarisiko (Hochwasser/Dürre)</Label>
            <Badge variant="secondary">{record.fields.klimarisiko?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Branchenrisiko-Score (0–100)</Label>
            <p className="text-sm">{record.fields.branchenrisiko_score ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Quelle des Branchenindex</Label>
            <p className="text-sm">{record.fields.branchenrisiko_quelle ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gewichtungsfaktor Umwelt (%)</Label>
            <p className="text-sm">{record.fields.gewichtung_umwelt ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gewichtungsfaktor Soziales (%)</Label>
            <p className="text-sm">{record.fields.gewichtung_soziales ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bewertungskommentar</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.risiko_kommentar ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gewichtungsfaktor Governance (%)</Label>
            <p className="text-sm">{record.fields.gewichtung_governance ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kombinations-Score (0–100)</Label>
            <p className="text-sm">{record.fields.kombinations_score ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Risikoklasse</Label>
            <Badge variant="secondary">{record.fields.risikoklasse?.label ?? '—'}</Badge>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}