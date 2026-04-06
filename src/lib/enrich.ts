import type { EnrichedEsgProfil, EnrichedMassnahmenplanCap, EnrichedRisikoVektor, EnrichedSelbstauskunftSaq, EnrichedVorfallmanagement, EnrichedWhistleblowing, EnrichedZertifikatsverwaltung } from '@/types/enriched';
import type { EsgProfil, MassnahmenplanCap, RisikoVektor, SelbstauskunftSaq, StakeholderStamm, Vorfallmanagement, Whistleblowing, Zertifikatsverwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface SelbstauskunftSaqMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
}

export function enrichSelbstauskunftSaq(
  selbstauskunftSaq: SelbstauskunftSaq[],
  maps: SelbstauskunftSaqMaps
): EnrichedSelbstauskunftSaq[] {
  return selbstauskunftSaq.map(r => ({
    ...r,
    saq_stakeholderName: resolveDisplay(r.fields.saq_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
  }));
}

interface WhistleblowingMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
}

export function enrichWhistleblowing(
  whistleblowing: Whistleblowing[],
  maps: WhistleblowingMaps
): EnrichedWhistleblowing[] {
  return whistleblowing.map(r => ({
    ...r,
    whistle_betroffene_stakeholderName: resolveDisplay(r.fields.whistle_betroffene_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
  }));
}

interface ZertifikatsverwaltungMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
}

export function enrichZertifikatsverwaltung(
  zertifikatsverwaltung: Zertifikatsverwaltung[],
  maps: ZertifikatsverwaltungMaps
): EnrichedZertifikatsverwaltung[] {
  return zertifikatsverwaltung.map(r => ({
    ...r,
    zert_stakeholderName: resolveDisplay(r.fields.zert_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
  }));
}

interface RisikoVektorMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
}

export function enrichRisikoVektor(
  risikoVektor: RisikoVektor[],
  maps: RisikoVektorMaps
): EnrichedRisikoVektor[] {
  return risikoVektor.map(r => ({
    ...r,
    risiko_stakeholderName: resolveDisplay(r.fields.risiko_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
  }));
}

interface MassnahmenplanCapMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
  risikoVektorMap: Map<string, RisikoVektor>;
}

export function enrichMassnahmenplanCap(
  massnahmenplanCap: MassnahmenplanCap[],
  maps: MassnahmenplanCapMaps
): EnrichedMassnahmenplanCap[] {
  return massnahmenplanCap.map(r => ({
    ...r,
    cap_stakeholderName: resolveDisplay(r.fields.cap_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
    cap_risikovektorName: resolveDisplay(r.fields.cap_risikovektor, maps.risikoVektorMap, 'branchenrisiko_quelle'),
  }));
}

interface EsgProfilMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
}

export function enrichEsgProfil(
  esgProfil: EsgProfil[],
  maps: EsgProfilMaps
): EnrichedEsgProfil[] {
  return esgProfil.map(r => ({
    ...r,
    esg_stakeholderName: resolveDisplay(r.fields.esg_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
  }));
}

interface VorfallmanagementMaps {
  stakeholderStammMap: Map<string, StakeholderStamm>;
}

export function enrichVorfallmanagement(
  vorfallmanagement: Vorfallmanagement[],
  maps: VorfallmanagementMaps
): EnrichedVorfallmanagement[] {
  return vorfallmanagement.map(r => ({
    ...r,
    incident_betroffene_stakeholderName: resolveDisplay(r.fields.incident_betroffene_stakeholder, maps.stakeholderStammMap, 'erp_kreditor_id'),
  }));
}
