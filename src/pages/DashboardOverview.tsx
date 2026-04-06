import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichSelbstauskunftSaq, enrichWhistleblowing, enrichZertifikatsverwaltung, enrichRisikoVektor, enrichMassnahmenplanCap, enrichEsgProfil, enrichVorfallmanagement } from '@/lib/enrich';
import type { StakeholderStamm } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StakeholderStammDialog } from '@/components/dialogs/StakeholderStammDialog';
import { MassnahmenplanCapDialog } from '@/components/dialogs/MassnahmenplanCapDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconBuilding, IconSearch, IconPlus, IconPencil, IconTrash,
  IconShieldCheck, IconAlertTriangle, IconFileText, IconUsers,
  IconChevronRight, IconX, IconClock, IconBadge
} from '@tabler/icons-react';
import { createRecordUrl } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';


const APPGROUP_ID = '69cfc2a494bd8cadf9968434';
const REPAIR_ENDPOINT = '/claude/build/repair';

type RisikoklasseKey = 'low' | 'medium' | 'high' | string;

function risikoColor(key: RisikoklasseKey | undefined) {
  if (key === 'high') return 'bg-red-100 text-red-700 border-red-200';
  if (key === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200';
  if (key === 'low') return 'bg-green-100 text-green-700 border-green-200';
  return 'bg-muted text-muted-foreground border-border';
}

function onboardingColor(key: string | undefined) {
  if (key === 'abgeschlossen') return 'bg-green-100 text-green-700 border-green-200';
  if (key === 'blockiert') return 'bg-red-100 text-red-700 border-red-200';
  if (key === 'in_bearbeitung') return 'bg-blue-100 text-blue-700 border-blue-200';
  return 'bg-muted text-muted-foreground border-border';
}

export default function DashboardOverview() {
  const {
    selbstauskunftSaq, whistleblowing, zertifikatsverwaltung, risikoVektor, stakeholderStamm, massnahmenplanCap, esgProfil, vorfallmanagement,
    risikoVektorMap, stakeholderStammMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedSelbstauskunftSaq = enrichSelbstauskunftSaq(selbstauskunftSaq, { stakeholderStammMap });
  const enrichedWhistleblowing = enrichWhistleblowing(whistleblowing, { stakeholderStammMap });
  const enrichedZertifikatsverwaltung = enrichZertifikatsverwaltung(zertifikatsverwaltung, { stakeholderStammMap });
  const enrichedRisikoVektor = enrichRisikoVektor(risikoVektor, { stakeholderStammMap });
  const enrichedMassnahmenplanCap = enrichMassnahmenplanCap(massnahmenplanCap, { stakeholderStammMap, risikoVektorMap });
  const enrichedEsgProfil = enrichEsgProfil(esgProfil, { stakeholderStammMap });
  const enrichedVorfallmanagement = enrichVorfallmanagement(vorfallmanagement, { stakeholderStammMap });

  // All hooks before early returns
  const [search, setSearch] = useState('');
  const [selectedStakeholder, setSelectedStakeholder] = useState<StakeholderStamm | null>(null);
  const [stakeholderDialogOpen, setStakeholderDialogOpen] = useState(false);
  const [editStakeholder, setEditStakeholder] = useState<StakeholderStamm | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StakeholderStamm | null>(null);
  const [capDialogOpen, setCapDialogOpen] = useState(false);

  // KPI stats
  const totalStakeholder = stakeholderStamm.length;
  const hochRisiko = risikoVektor.filter(r => r.fields.risikoklasse?.key === 'high').length;
  const offeneCAPs = massnahmenplanCap.filter(c => c.fields.cap_status?.key === 'offen' || c.fields.cap_status?.key === 'in_bearbeitung').length;
  const offeneVorfaelle = vorfallmanagement.filter(v => v.fields.incident_status?.key === 'offen' || v.fields.incident_status?.key === 'in_bearbeitung').length;

  // Build per-stakeholder risk map
  const risikoByStakeholder = useMemo(() => {
    const m = new Map<string, typeof enrichedRisikoVektor[0]>();
    enrichedRisikoVektor.forEach(r => {
      const url = r.fields.risiko_stakeholder;
      if (!url) return;
      const match = url.match(/([a-f0-9]{24})$/i);
      if (match) m.set(match[1], r);
    });
    return m;
  }, [enrichedRisikoVektor]);

  const capsByStakeholder = useMemo(() => {
    const m = new Map<string, typeof enrichedMassnahmenplanCap>();
    enrichedMassnahmenplanCap.forEach(c => {
      const url = c.fields.cap_stakeholder;
      if (!url) return;
      const match = url.match(/([a-f0-9]{24})$/i);
      if (match) {
        const existing = m.get(match[1]) ?? [];
        existing.push(c);
        m.set(match[1], existing);
      }
    });
    return m;
  }, [enrichedMassnahmenplanCap]);

  const esgByStakeholder = useMemo(() => {
    const m = new Map<string, typeof enrichedEsgProfil[0]>();
    enrichedEsgProfil.forEach(e => {
      const url = e.fields.esg_stakeholder;
      if (!url) return;
      const match = url.match(/([a-f0-9]{24})$/i);
      if (match) m.set(match[1], e);
    });
    return m;
  }, [enrichedEsgProfil]);

  const zertByStakeholder = useMemo(() => {
    const m = new Map<string, typeof enrichedZertifikatsverwaltung>();
    enrichedZertifikatsverwaltung.forEach(z => {
      const url = z.fields.zert_stakeholder;
      if (!url) return;
      const match = url.match(/([a-f0-9]{24})$/i);
      if (match) {
        const existing = m.get(match[1]) ?? [];
        existing.push(z);
        m.set(match[1], existing);
      }
    });
    return m;
  }, [enrichedZertifikatsverwaltung]);

  const saqByStakeholder = useMemo(() => {
    const m = new Map<string, typeof enrichedSelbstauskunftSaq>();
    enrichedSelbstauskunftSaq.forEach(s => {
      const url = s.fields.saq_stakeholder;
      if (!url) return;
      const match = url.match(/([a-f0-9]{24})$/i);
      if (match) {
        const existing = m.get(match[1]) ?? [];
        existing.push(s);
        m.set(match[1], existing);
      }
    });
    return m;
  }, [enrichedSelbstauskunftSaq]);

  const filteredStakeholder = useMemo(() => {
    const q = search.toLowerCase();
    return stakeholderStamm.filter(s =>
      !q ||
      (s.fields.firmenname ?? '').toLowerCase().includes(q) ||
      (s.fields.erp_kreditor_id ?? '').toLowerCase().includes(q) ||
      (s.fields.stadt ?? '').toLowerCase().includes(q) ||
      (s.fields.land ?? '').toLowerCase().includes(q)
    );
  }, [stakeholderStamm, search]);

  // Detail panel data for selected stakeholder
  const selectedRisiko = selectedStakeholder ? risikoByStakeholder.get(selectedStakeholder.record_id) : null;
  const selectedCAPs = selectedStakeholder ? (capsByStakeholder.get(selectedStakeholder.record_id) ?? []) : [];
  const selectedESG = selectedStakeholder ? esgByStakeholder.get(selectedStakeholder.record_id) : null;
  const selectedZerts = selectedStakeholder ? (zertByStakeholder.get(selectedStakeholder.record_id) ?? []) : [];
  const selectedSAQs = selectedStakeholder ? (saqByStakeholder.get(selectedStakeholder.record_id) ?? []) : [];

  const handleDeleteStakeholder = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteStakeholderStammEntry(deleteTarget.record_id);
    if (selectedStakeholder?.record_id === deleteTarget.record_id) setSelectedStakeholder(null);
    setDeleteTarget(null);
    fetchAll();
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-5 pb-8">
      {/* KPI-Leiste */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Stakeholder"
          value={String(totalStakeholder)}
          description="Gesamt registriert"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Hohes Risiko"
          value={String(hochRisiko)}
          description="Risikoklasse High"
          icon={<IconAlertTriangle size={18} className="text-red-500" />}
        />
        <StatCard
          title="Offene CAPs"
          value={String(offeneCAPs)}
          description="Maßnahmen offen/aktiv"
          icon={<IconClock size={18} className="text-amber-500" />}
        />
        <StatCard
          title="Vorfälle"
          value={String(offeneVorfaelle)}
          description="Offen/In Bearbeitung"
          icon={<IconAlertCircle size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Haupt-Workspace: Stakeholder-Liste + Detail-Panel */}
      <div className="flex gap-4 min-h-[520px]">
        {/* Stakeholder-Masterliste */}
        <div className={`flex flex-col bg-card border border-border rounded-2xl overflow-hidden transition-all ${selectedStakeholder ? 'w-full lg:w-[400px] shrink-0' : 'w-full'}`}>
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
            <IconBuilding size={16} className="text-muted-foreground shrink-0" />
            <span className="font-semibold text-sm">Stakeholder</span>
            <div className="flex-1" />
            <Button size="sm" onClick={() => { setEditStakeholder(null); setStakeholderDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Neu</span>
            </Button>
          </div>
          {/* Suche */}
          <div className="px-3 py-2 border-b border-border">
            <div className="relative">
              <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Suchen..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-7 h-8 text-sm"
              />
            </div>
          </div>
          {/* Liste */}
          <div className="flex-1 overflow-y-auto">
            {filteredStakeholder.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <IconBuilding size={40} stroke={1.5} />
                <p className="text-sm">{search ? 'Keine Ergebnisse' : 'Noch keine Stakeholder'}</p>
              </div>
            ) : (
              filteredStakeholder.map(s => {
                const risiko = risikoByStakeholder.get(s.record_id);
                const risikoKey = risiko?.fields.risikoklasse?.key;
                const caps = capsByStakeholder.get(s.record_id) ?? [];
                const offeneCaps = caps.filter(c => c.fields.cap_status?.key === 'offen' || c.fields.cap_status?.key === 'in_bearbeitung').length;
                const isSelected = selectedStakeholder?.record_id === s.record_id;
                return (
                  <button
                    key={s.record_id}
                    onClick={() => setSelectedStakeholder(isSelected ? null : s)}
                    className={`w-full text-left px-4 py-3 border-b border-border/50 hover:bg-accent/40 transition-colors flex items-center gap-3 min-w-0 ${isSelected ? 'bg-accent' : ''}`}
                  >
                    <div className={`w-2 h-2 rounded-full shrink-0 ${risikoKey === 'high' ? 'bg-red-500' : risikoKey === 'medium' ? 'bg-amber-400' : risikoKey === 'low' ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-sm truncate">{s.fields.firmenname ?? '—'}</span>
                        {s.fields.zahlungssperre && <Badge variant="outline" className="text-xs text-red-600 border-red-200 shrink-0">Zahlungssperre</Badge>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        {s.fields.erp_kreditor_id && <span className="text-xs text-muted-foreground">{s.fields.erp_kreditor_id}</span>}
                        {s.fields.land && <span className="text-xs text-muted-foreground">· {s.fields.land}</span>}
                        {s.fields.stakeholder_typ && <Badge variant="outline" className="text-xs shrink-0">{s.fields.stakeholder_typ.label}</Badge>}
                        {offeneCaps > 0 && <Badge variant="outline" className="text-xs text-amber-700 border-amber-200 shrink-0">{offeneCaps} CAP</Badge>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {risiko && (
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${risikoColor(risikoKey)}`}>
                          {risiko.fields.risikoklasse?.label ?? risikoKey}
                        </span>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); setEditStakeholder(s); setStakeholderDialogOpen(true); }}
                        className="p-1 rounded hover:bg-accent text-muted-foreground"
                      >
                        <IconPencil size={13} />
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); setDeleteTarget(s); }}
                        className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                      >
                        <IconTrash size={13} />
                      </button>
                      <IconChevronRight size={14} className={`text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Detail-Panel */}
        {selectedStakeholder && (
          <div className="hidden lg:flex flex-col flex-1 min-w-0 bg-card border border-border rounded-2xl overflow-hidden">
            {/* Panel Header */}
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-border bg-muted/30">
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-base truncate">{selectedStakeholder.fields.firmenname ?? '—'}</h2>
                <p className="text-xs text-muted-foreground">{selectedStakeholder.fields.stakeholder_typ?.label} {selectedStakeholder.fields.erp_kreditor_id ? `· ${selectedStakeholder.fields.erp_kreditor_id}` : ''}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedStakeholder.fields.onboarding_status && (
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${onboardingColor(selectedStakeholder.fields.onboarding_status.key)}`}>
                    {selectedStakeholder.fields.onboarding_status.label}
                  </span>
                )}
                <button onClick={() => setSelectedStakeholder(null)} className="p-1 rounded hover:bg-accent text-muted-foreground">
                  <IconX size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Stammdaten */}
              <div className="grid grid-cols-2 gap-3">
                {selectedStakeholder.fields.land && (
                  <div className="bg-muted/40 rounded-xl p-3">
                    <p className="text-xs text-muted-foreground mb-0.5">Land</p>
                    <p className="text-sm font-medium">{selectedStakeholder.fields.land}</p>
                  </div>
                )}
                {selectedStakeholder.fields.sektor && (
                  <div className="bg-muted/40 rounded-xl p-3">
                    <p className="text-xs text-muted-foreground mb-0.5">Sektor</p>
                    <p className="text-sm font-medium">{selectedStakeholder.fields.sektor}</p>
                  </div>
                )}
                {selectedStakeholder.fields.warengruppe && (
                  <div className="bg-muted/40 rounded-xl p-3">
                    <p className="text-xs text-muted-foreground mb-0.5">Warengruppe</p>
                    <p className="text-sm font-medium">{selectedStakeholder.fields.warengruppe}</p>
                  </div>
                )}
                {selectedStakeholder.fields.coc_datum && (
                  <div className="bg-muted/40 rounded-xl p-3">
                    <p className="text-xs text-muted-foreground mb-0.5">CoC unterzeichnet</p>
                    <p className="text-sm font-medium">{selectedStakeholder.fields.coc_unterschrift ? `✓ ${formatDate(selectedStakeholder.fields.coc_datum)}` : 'Nein'}</p>
                  </div>
                )}
              </div>

              {/* Risiko-Vektor */}
              <div className="border border-border rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/30 border-b border-border">
                  <IconAlertTriangle size={14} className="text-muted-foreground" />
                  <span className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Risiko-Vektor</span>
                </div>
                {selectedRisiko ? (
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm px-3 py-1 rounded-full border font-semibold ${risikoColor(selectedRisiko.fields.risikoklasse?.key)}`}>
                        {selectedRisiko.fields.risikoklasse?.label ?? 'Unbekannt'}
                      </span>
                      {selectedRisiko.fields.kombinations_score != null && (
                        <span className="text-sm text-muted-foreground">Score: <strong className="text-foreground">{selectedRisiko.fields.kombinations_score}</strong></span>
                      )}
                      {selectedRisiko.fields.bewertungsdatum_risiko && (
                        <span className="text-xs text-muted-foreground">Stand: {formatDate(selectedRisiko.fields.bewertungsdatum_risiko)}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedRisiko.fields.ituc_score != null && (
                        <div className="text-center bg-muted/40 rounded-lg p-2">
                          <p className="text-xs text-muted-foreground">ITUC</p>
                          <p className="font-semibold text-sm">{selectedRisiko.fields.ituc_score}</p>
                        </div>
                      )}
                      {selectedRisiko.fields.transparency_score != null && (
                        <div className="text-center bg-muted/40 rounded-lg p-2">
                          <p className="text-xs text-muted-foreground">Transparenz</p>
                          <p className="font-semibold text-sm">{selectedRisiko.fields.transparency_score}</p>
                        </div>
                      )}
                      {selectedRisiko.fields.branchenrisiko_score != null && (
                        <div className="text-center bg-muted/40 rounded-lg p-2">
                          <p className="text-xs text-muted-foreground">Branche</p>
                          <p className="font-semibold text-sm">{selectedRisiko.fields.branchenrisiko_score}</p>
                        </div>
                      )}
                    </div>
                    {selectedRisiko.fields.politische_stabilitaet && (
                      <p className="text-xs text-muted-foreground">Polit. Stabilität: <span className="text-foreground">{selectedRisiko.fields.politische_stabilitaet.label}</span></p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
                    <IconAlertCircle size={14} />
                    Kein Risiko-Vektor vorhanden
                  </div>
                )}
              </div>

              {/* ESG-Profil */}
              {selectedESG && (
                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/30 border-b border-border">
                    <IconShieldCheck size={14} className="text-muted-foreground" />
                    <span className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">ESG-Profil</span>
                    {selectedESG.fields.bewertungsperiode && <span className="text-xs text-muted-foreground ml-auto">{selectedESG.fields.bewertungsperiode}</span>}
                  </div>
                  <div className="p-4">
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {selectedESG.fields.score_umwelt != null && (
                        <div className="text-center bg-green-50 rounded-lg p-2 border border-green-100">
                          <p className="text-xs text-green-700">Umwelt</p>
                          <p className="font-bold text-base text-green-800">{selectedESG.fields.score_umwelt}</p>
                        </div>
                      )}
                      {selectedESG.fields.score_soziales != null && (
                        <div className="text-center bg-blue-50 rounded-lg p-2 border border-blue-100">
                          <p className="text-xs text-blue-700">Soziales</p>
                          <p className="font-bold text-base text-blue-800">{selectedESG.fields.score_soziales}</p>
                        </div>
                      )}
                      {selectedESG.fields.score_governance != null && (
                        <div className="text-center bg-purple-50 rounded-lg p-2 border border-purple-100">
                          <p className="text-xs text-purple-700">Governance</p>
                          <p className="font-bold text-base text-purple-800">{selectedESG.fields.score_governance}</p>
                        </div>
                      )}
                    </div>
                    {selectedESG.fields.score_gesamt != null && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Gesamtscore</span>
                        <span className="font-bold text-lg">{selectedESG.fields.score_gesamt}</span>
                      </div>
                    )}
                    {selectedESG.fields.saq_status && (
                      <p className="text-xs text-muted-foreground mt-2">SAQ-Status: <span className="text-foreground">{selectedESG.fields.saq_status.label}</span></p>
                    )}
                  </div>
                </div>
              )}

              {/* SAQs */}
              {selectedSAQs.length > 0 && (
                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/30 border-b border-border">
                    <IconFileText size={14} className="text-muted-foreground" />
                    <span className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Selbstauskunft (SAQ)</span>
                    <span className="ml-auto text-xs bg-muted rounded-full px-1.5 py-0.5">{selectedSAQs.length}</span>
                  </div>
                  <div className="divide-y divide-border/50">
                    {selectedSAQs.slice(0, 3).map(s => (
                      <div key={s.record_id} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{s.fields.saq_fragebogen_typ?.label ?? '—'}</p>
                          <p className="text-xs text-muted-foreground">{s.fields.saq_bewertungsperiode ?? ''} {s.fields.saq_versanddatum ? `· ${formatDate(s.fields.saq_versanddatum)}` : ''}</p>
                        </div>
                        {s.fields.saq_gesamtstatus && (
                          <Badge variant="outline" className={`text-xs shrink-0 ${s.fields.saq_gesamtstatus.key === 'vollstaendig' ? 'border-green-200 text-green-700' : s.fields.saq_gesamtstatus.key === 'kritisch' ? 'border-red-200 text-red-700' : ''}`}>
                            {s.fields.saq_gesamtstatus.label}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Zertifikate */}
              {selectedZerts.length > 0 && (
                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/30 border-b border-border">
                    <IconBadge size={14} className="text-muted-foreground" />
                    <span className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Zertifikate</span>
                    <span className="ml-auto text-xs bg-muted rounded-full px-1.5 py-0.5">{selectedZerts.length}</span>
                  </div>
                  <div className="divide-y divide-border/50">
                    {selectedZerts.slice(0, 4).map(z => (
                      <div key={z.record_id} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{z.fields.zertifikat_typ?.label ?? '—'}</p>
                          <p className="text-xs text-muted-foreground">
                            {z.fields.ausstellende_organisation ?? ''}
                            {z.fields.ablaufdatum ? ` · bis ${formatDate(z.fields.ablaufdatum)}` : ''}
                          </p>
                        </div>
                        {z.fields.verifizierungsstatus && (
                          <Badge variant="outline" className={`text-xs shrink-0 ${z.fields.verifizierungsstatus.key === 'verifiziert' ? 'border-green-200 text-green-700' : z.fields.verifizierungsstatus.key === 'abgelehnt' || z.fields.verifizierungsstatus.key === 'abgelaufen' ? 'border-red-200 text-red-700' : ''}`}>
                            {z.fields.verifizierungsstatus.label}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CAPs */}
              <div className="border border-border rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/30 border-b border-border">
                  <IconClock size={14} className="text-muted-foreground" />
                  <span className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Maßnahmen (CAP)</span>
                  <span className="ml-auto text-xs bg-muted rounded-full px-1.5 py-0.5">{selectedCAPs.length}</span>
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs ml-1" onClick={() => setCapDialogOpen(true)}>
                    <IconPlus size={12} className="mr-1" />Neu
                  </Button>
                </div>
                {selectedCAPs.length === 0 ? (
                  <div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
                    <IconCheck size={14} />
                    Keine Maßnahmen vorhanden
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {selectedCAPs.slice(0, 5).map(c => (
                      <div key={c.record_id} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{c.fields.cap_titel ?? '—'}</p>
                          <p className="text-xs text-muted-foreground">
                            {c.fields.cap_prioritaet?.label ?? ''}
                            {c.fields.cap_deadline ? ` · Fällig ${formatDate(c.fields.cap_deadline)}` : ''}
                          </p>
                        </div>
                        {c.fields.cap_status && (
                          <Badge variant="outline" className={`text-xs shrink-0 ${c.fields.cap_status.key === 'abgeschlossen' ? 'border-green-200 text-green-700' : c.fields.cap_status.key === 'offen' ? 'border-amber-200 text-amber-700' : ''}`}>
                            {c.fields.cap_status.label}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Vorfälle-Leiste */}
      {enrichedVorfallmanagement.filter(v => v.fields.incident_status?.key !== 'abgeschlossen').length > 0 && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
            <IconAlertCircle size={16} className="text-red-500 shrink-0" />
            <span className="font-semibold text-sm">Offene Vorfälle</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-2 text-left font-medium">Bezeichnung</th>
                  <th className="px-4 py-2 text-left font-medium">Typ</th>
                  <th className="px-4 py-2 text-left font-medium">Schweregrad</th>
                  <th className="px-4 py-2 text-left font-medium">Datum</th>
                  <th className="px-4 py-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {enrichedVorfallmanagement
                  .filter(v => v.fields.incident_status?.key !== 'abgeschlossen')
                  .slice(0, 8)
                  .map(v => (
                    <tr key={v.record_id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                      <td className="px-4 py-3 font-medium truncate max-w-[200px]">{v.fields.incident_bezeichnung ?? '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{v.fields.incident_typ?.label ?? '—'}</td>
                      <td className="px-4 py-3">
                        {v.fields.incident_schweregrad && (
                          <span className={`px-2 py-0.5 rounded-full text-xs border ${v.fields.incident_schweregrad.key === 'hoch' ? 'bg-red-100 text-red-700 border-red-200' : v.fields.incident_schweregrad.key === 'mittel' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-green-100 text-green-700 border-green-200'}`}>
                            {v.fields.incident_schweregrad.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{v.fields.incident_datum ? formatDate(v.fields.incident_datum) : '—'}</td>
                      <td className="px-4 py-3">
                        {v.fields.incident_status && (
                          <Badge variant="outline" className="text-xs">{v.fields.incident_status.label}</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dialoge */}
      <StakeholderStammDialog
        open={stakeholderDialogOpen}
        onClose={() => { setStakeholderDialogOpen(false); setEditStakeholder(null); }}
        onSubmit={async (fields) => {
          if (editStakeholder) {
            await LivingAppsService.updateStakeholderStammEntry(editStakeholder.record_id, fields);
          } else {
            await LivingAppsService.createStakeholderStammEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editStakeholder?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['StakeholderStamm']}
        enablePhotoLocation={AI_PHOTO_LOCATION['StakeholderStamm']}
      />

      <MassnahmenplanCapDialog
        open={capDialogOpen}
        onClose={() => setCapDialogOpen(false)}
        onSubmit={async (fields) => {
          await LivingAppsService.createMassnahmenplanCapEntry(fields);
          fetchAll();
        }}
        defaultValues={selectedStakeholder ? {
          cap_stakeholder: createRecordUrl(APP_IDS.STAKEHOLDER_STAMM, selectedStakeholder.record_id)
        } : undefined}
        stakeholder_stammList={stakeholderStamm}
        risiko_vektorList={risikoVektor}
        enablePhotoScan={AI_PHOTO_SCAN['MassnahmenplanCap']}
        enablePhotoLocation={AI_PHOTO_LOCATION['MassnahmenplanCap']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Stakeholder löschen"
        description={`Möchtest du "${deleteTarget?.fields.firmenname ?? 'diesen Stakeholder'}" wirklich löschen? Alle verknüpften Daten bleiben erhalten.`}
        onConfirm={handleDeleteStakeholder}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-[520px] rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
