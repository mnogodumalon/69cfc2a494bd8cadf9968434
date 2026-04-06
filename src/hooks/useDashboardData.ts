import { useState, useEffect, useMemo, useCallback } from 'react';
import type { SelbstauskunftSaq, Whistleblowing, Zertifikatsverwaltung, RisikoVektor, StakeholderStamm, MassnahmenplanCap, EsgProfil, Vorfallmanagement } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [selbstauskunftSaq, setSelbstauskunftSaq] = useState<SelbstauskunftSaq[]>([]);
  const [whistleblowing, setWhistleblowing] = useState<Whistleblowing[]>([]);
  const [zertifikatsverwaltung, setZertifikatsverwaltung] = useState<Zertifikatsverwaltung[]>([]);
  const [risikoVektor, setRisikoVektor] = useState<RisikoVektor[]>([]);
  const [stakeholderStamm, setStakeholderStamm] = useState<StakeholderStamm[]>([]);
  const [massnahmenplanCap, setMassnahmenplanCap] = useState<MassnahmenplanCap[]>([]);
  const [esgProfil, setEsgProfil] = useState<EsgProfil[]>([]);
  const [vorfallmanagement, setVorfallmanagement] = useState<Vorfallmanagement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [selbstauskunftSaqData, whistleblowingData, zertifikatsverwaltungData, risikoVektorData, stakeholderStammData, massnahmenplanCapData, esgProfilData, vorfallmanagementData] = await Promise.all([
        LivingAppsService.getSelbstauskunftSaq(),
        LivingAppsService.getWhistleblowing(),
        LivingAppsService.getZertifikatsverwaltung(),
        LivingAppsService.getRisikoVektor(),
        LivingAppsService.getStakeholderStamm(),
        LivingAppsService.getMassnahmenplanCap(),
        LivingAppsService.getEsgProfil(),
        LivingAppsService.getVorfallmanagement(),
      ]);
      setSelbstauskunftSaq(selbstauskunftSaqData);
      setWhistleblowing(whistleblowingData);
      setZertifikatsverwaltung(zertifikatsverwaltungData);
      setRisikoVektor(risikoVektorData);
      setStakeholderStamm(stakeholderStammData);
      setMassnahmenplanCap(massnahmenplanCapData);
      setEsgProfil(esgProfilData);
      setVorfallmanagement(vorfallmanagementData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [selbstauskunftSaqData, whistleblowingData, zertifikatsverwaltungData, risikoVektorData, stakeholderStammData, massnahmenplanCapData, esgProfilData, vorfallmanagementData] = await Promise.all([
          LivingAppsService.getSelbstauskunftSaq(),
          LivingAppsService.getWhistleblowing(),
          LivingAppsService.getZertifikatsverwaltung(),
          LivingAppsService.getRisikoVektor(),
          LivingAppsService.getStakeholderStamm(),
          LivingAppsService.getMassnahmenplanCap(),
          LivingAppsService.getEsgProfil(),
          LivingAppsService.getVorfallmanagement(),
        ]);
        setSelbstauskunftSaq(selbstauskunftSaqData);
        setWhistleblowing(whistleblowingData);
        setZertifikatsverwaltung(zertifikatsverwaltungData);
        setRisikoVektor(risikoVektorData);
        setStakeholderStamm(stakeholderStammData);
        setMassnahmenplanCap(massnahmenplanCapData);
        setEsgProfil(esgProfilData);
        setVorfallmanagement(vorfallmanagementData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const risikoVektorMap = useMemo(() => {
    const m = new Map<string, RisikoVektor>();
    risikoVektor.forEach(r => m.set(r.record_id, r));
    return m;
  }, [risikoVektor]);

  const stakeholderStammMap = useMemo(() => {
    const m = new Map<string, StakeholderStamm>();
    stakeholderStamm.forEach(r => m.set(r.record_id, r));
    return m;
  }, [stakeholderStamm]);

  return { selbstauskunftSaq, setSelbstauskunftSaq, whistleblowing, setWhistleblowing, zertifikatsverwaltung, setZertifikatsverwaltung, risikoVektor, setRisikoVektor, stakeholderStamm, setStakeholderStamm, massnahmenplanCap, setMassnahmenplanCap, esgProfil, setEsgProfil, vorfallmanagement, setVorfallmanagement, loading, error, fetchAll, risikoVektorMap, stakeholderStammMap };
}