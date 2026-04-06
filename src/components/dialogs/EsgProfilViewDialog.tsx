import type { EsgProfil, StakeholderStamm } from '@/types/app';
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

interface EsgProfilViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: EsgProfil | null;
  onEdit: (record: EsgProfil) => void;
  stakeholder_stammList: StakeholderStamm[];
}

export function EsgProfilViewDialog({ open, onClose, record, onEdit, stakeholder_stammList }: EsgProfilViewDialogProps) {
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
          <DialogTitle>ESG-Profil anzeigen</DialogTitle>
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
            <p className="text-sm">{getStakeholderStammDisplayName(record.fields.esg_stakeholder)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bewertungsperiode</Label>
            <p className="text-sm">{record.fields.bewertungsperiode ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datum der Bewertung</Label>
            <p className="text-sm">{formatDate(record.fields.bewertungsdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">SAQ-Status</Label>
            <Badge variant="secondary">{record.fields.saq_status?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">SAQ-Frist</Label>
            <p className="text-sm">{formatDate(record.fields.saq_frist)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Umwelt-Score (E)</Label>
            <p className="text-sm">{record.fields.score_umwelt ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Sozial-Score (S)</Label>
            <p className="text-sm">{record.fields.score_soziales ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Governance-Score (G)</Label>
            <p className="text-sm">{record.fields.score_governance ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gesamt-ESG-Score</Label>
            <p className="text-sm">{record.fields.score_gesamt ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Prüfvermerk / Kommentar</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.pruefvermerk ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Geprüft von – Vorname</Label>
            <p className="text-sm">{record.fields.geprueft_von_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Geprüft von – Nachname</Label>
            <p className="text-sm">{record.fields.geprueft_von_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nächste Bewertung fällig am</Label>
            <p className="text-sm">{formatDate(record.fields.naechste_bewertung)}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}