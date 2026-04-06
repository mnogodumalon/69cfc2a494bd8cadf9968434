// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS, LOOKUP_OPTIONS, FIELD_TYPES } from '@/types/app';
import type { SelbstauskunftSaq, Whistleblowing, Zertifikatsverwaltung, RisikoVektor, StakeholderStamm, MassnahmenplanCap, EsgProfil, Vorfallmanagement, CreateSelbstauskunftSaq, CreateWhistleblowing, CreateZertifikatsverwaltung, CreateRisikoVektor, CreateStakeholderStamm, CreateMassnahmenplanCap, CreateEsgProfil, CreateVorfallmanagement } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) window.dispatchEvent(new Event('auth-error'));
    throw new Error(await response.text());
  }
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) window.dispatchEvent(new Event('auth-error'));
    throw new Error(`File upload failed: ${res.status}`);
  }
  const data = await res.json();
  return data.url;
}

function enrichLookupFields<T extends { fields: Record<string, unknown> }>(
  records: T[], entityKey: string
): T[] {
  const opts = LOOKUP_OPTIONS[entityKey];
  if (!opts) return records;
  return records.map(r => {
    const fields = { ...r.fields };
    for (const [fieldKey, options] of Object.entries(opts)) {
      const val = fields[fieldKey];
      if (typeof val === 'string') {
        const m = options.find(o => o.key === val);
        fields[fieldKey] = m ?? { key: val, label: val };
      } else if (Array.isArray(val)) {
        fields[fieldKey] = val.map(v => {
          if (typeof v === 'string') {
            const m = options.find(o => o.key === v);
            return m ?? { key: v, label: v };
          }
          return v;
        });
      }
    }
    return { ...r, fields } as T;
  });
}

/** Normalize fields for API writes: strip lookup objects to keys, fix date formats. */
export function cleanFieldsForApi(
  fields: Record<string, unknown>,
  entityKey: string
): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...fields };
  for (const [k, v] of Object.entries(clean)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'key' in v) clean[k] = (v as any).key;
    if (Array.isArray(v)) clean[k] = v.map((item: any) => item && typeof item === 'object' && 'key' in item ? item.key : item);
  }
  const types = FIELD_TYPES[entityKey];
  if (types) {
    for (const [k, ft] of Object.entries(types)) {
      if (!(k in clean)) continue;
      const val = clean[k];
      // applookup fields: undefined → null (clear single reference)
      if ((ft === 'applookup/select' || ft === 'applookup/choice') && val === undefined) { clean[k] = null; continue; }
      // multipleapplookup fields: undefined/null → [] (clear multi reference)
      if ((ft === 'multipleapplookup/select' || ft === 'multipleapplookup/choice') && (val === undefined || val === null)) { clean[k] = []; continue; }
      // lookup fields: undefined → null (clear single lookup)
      if ((ft.startsWith('lookup/')) && val === undefined) { clean[k] = null; continue; }
      // multiplelookup fields: undefined/null → [] (clear multi lookup)
      if ((ft.startsWith('multiplelookup/')) && (val === undefined || val === null)) { clean[k] = []; continue; }
      if (typeof val !== 'string' || !val) continue;
      if (ft === 'date/datetimeminute') clean[k] = val.slice(0, 16);
      else if (ft === 'date/date') clean[k] = val.slice(0, 10);
    }
  }
  return clean;
}

let _cachedUserProfile: Record<string, unknown> | null = null;

export async function getUserProfile(): Promise<Record<string, unknown>> {
  if (_cachedUserProfile) return _cachedUserProfile;
  const raw = await callApi('GET', '/user');
  const skip = new Set(['id', 'image', 'lang', 'gender', 'title', 'fax', 'menus', 'initials']);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v != null && !skip.has(k)) data[k] = v;
  }
  _cachedUserProfile = data;
  return data;
}

export interface HeaderProfile {
  firstname: string;
  surname: string;
  email: string;
  image: string | null;
  company: string | null;
}

let _cachedHeaderProfile: HeaderProfile | null = null;

export async function getHeaderProfile(): Promise<HeaderProfile> {
  if (_cachedHeaderProfile) return _cachedHeaderProfile;
  const raw = await callApi('GET', '/user');
  _cachedHeaderProfile = {
    firstname: raw.firstname ?? '',
    surname: raw.surname ?? '',
    email: raw.email ?? '',
    image: raw.image ?? null,
    company: raw.company ?? null,
  };
  return _cachedHeaderProfile;
}

export interface AppGroupInfo {
  id: string;
  name: string;
  image: string | null;
  createdat: string;
  /** Resolved link: /objects/{id}/ if the dashboard exists, otherwise /gateway/apps/{firstAppId}?template=list_page */
  href: string;
}

let _cachedAppGroups: AppGroupInfo[] | null = null;

export async function getAppGroups(): Promise<AppGroupInfo[]> {
  if (_cachedAppGroups) return _cachedAppGroups;
  const raw = await callApi('GET', '/appgroups?with=apps');
  const groups: AppGroupInfo[] = Object.values(raw)
    .map((g: any) => {
      const firstAppId = Object.keys(g.apps ?? {})[0] ?? g.id;
      return {
        id: g.id,
        name: g.name,
        image: g.image ?? null,
        createdat: g.createdat ?? '',
        href: `/gateway/apps/${firstAppId}?template=list_page`,
        _firstAppId: firstAppId,
      };
    })
    .sort((a, b) => b.createdat.localeCompare(a.createdat));

  // Check which appgroups have a deployed dashboard via app params
  const paramChecks = await Promise.allSettled(
    groups.map(g => callApi('GET', `/apps/${(g as any)._firstAppId}/params/la_page_header_additional_url`))
  );
  paramChecks.forEach((result, i) => {
    if (result.status !== 'fulfilled' || !result.value) return;
    const url = result.value.value;
    if (typeof url === 'string' && url.length > 0) {
      try { groups[i].href = new URL(url).pathname; } catch { groups[i].href = url; }
    }
  });

  // Clean up internal helper property
  groups.forEach(g => delete (g as any)._firstAppId);

  _cachedAppGroups = groups;
  return _cachedAppGroups;
}

export class LivingAppsService {
  // --- SELBSTAUSKUNFT_(SAQ) ---
  static async getSelbstauskunftSaq(): Promise<SelbstauskunftSaq[]> {
    const data = await callApi('GET', `/apps/${APP_IDS['SELBSTAUSKUNFT_(SAQ)']}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as SelbstauskunftSaq[];
    return enrichLookupFields(records, 'selbstauskunft_(saq)');
  }
  static async getSelbstauskunftSaqEntry(id: string): Promise<SelbstauskunftSaq | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS['SELBSTAUSKUNFT_(SAQ)']}/records/${id}`);
    const record = { record_id: data.id, ...data } as SelbstauskunftSaq;
    return enrichLookupFields([record], 'selbstauskunft_(saq)')[0];
  }
  static async createSelbstauskunftSaqEntry(fields: CreateSelbstauskunftSaq) {
    return callApi('POST', `/apps/${APP_IDS['SELBSTAUSKUNFT_(SAQ)']}/records`, { fields: cleanFieldsForApi(fields as any, 'selbstauskunft_(saq)') });
  }
  static async updateSelbstauskunftSaqEntry(id: string, fields: Partial<CreateSelbstauskunftSaq>) {
    return callApi('PATCH', `/apps/${APP_IDS['SELBSTAUSKUNFT_(SAQ)']}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'selbstauskunft_(saq)') });
  }
  static async deleteSelbstauskunftSaqEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS['SELBSTAUSKUNFT_(SAQ)']}/records/${id}`);
  }

  // --- WHISTLEBLOWING ---
  static async getWhistleblowing(): Promise<Whistleblowing[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.WHISTLEBLOWING}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Whistleblowing[];
    return enrichLookupFields(records, 'whistleblowing');
  }
  static async getWhistleblowingEntry(id: string): Promise<Whistleblowing | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.WHISTLEBLOWING}/records/${id}`);
    const record = { record_id: data.id, ...data } as Whistleblowing;
    return enrichLookupFields([record], 'whistleblowing')[0];
  }
  static async createWhistleblowingEntry(fields: CreateWhistleblowing) {
    return callApi('POST', `/apps/${APP_IDS.WHISTLEBLOWING}/records`, { fields: cleanFieldsForApi(fields as any, 'whistleblowing') });
  }
  static async updateWhistleblowingEntry(id: string, fields: Partial<CreateWhistleblowing>) {
    return callApi('PATCH', `/apps/${APP_IDS.WHISTLEBLOWING}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'whistleblowing') });
  }
  static async deleteWhistleblowingEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.WHISTLEBLOWING}/records/${id}`);
  }

  // --- ZERTIFIKATSVERWALTUNG ---
  static async getZertifikatsverwaltung(): Promise<Zertifikatsverwaltung[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZERTIFIKATSVERWALTUNG}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Zertifikatsverwaltung[];
    return enrichLookupFields(records, 'zertifikatsverwaltung');
  }
  static async getZertifikatsverwaltungEntry(id: string): Promise<Zertifikatsverwaltung | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZERTIFIKATSVERWALTUNG}/records/${id}`);
    const record = { record_id: data.id, ...data } as Zertifikatsverwaltung;
    return enrichLookupFields([record], 'zertifikatsverwaltung')[0];
  }
  static async createZertifikatsverwaltungEntry(fields: CreateZertifikatsverwaltung) {
    return callApi('POST', `/apps/${APP_IDS.ZERTIFIKATSVERWALTUNG}/records`, { fields: cleanFieldsForApi(fields as any, 'zertifikatsverwaltung') });
  }
  static async updateZertifikatsverwaltungEntry(id: string, fields: Partial<CreateZertifikatsverwaltung>) {
    return callApi('PATCH', `/apps/${APP_IDS.ZERTIFIKATSVERWALTUNG}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'zertifikatsverwaltung') });
  }
  static async deleteZertifikatsverwaltungEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ZERTIFIKATSVERWALTUNG}/records/${id}`);
  }

  // --- RISIKO_VEKTOR ---
  static async getRisikoVektor(): Promise<RisikoVektor[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.RISIKO_VEKTOR}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as RisikoVektor[];
    return enrichLookupFields(records, 'risiko_vektor');
  }
  static async getRisikoVektorEntry(id: string): Promise<RisikoVektor | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.RISIKO_VEKTOR}/records/${id}`);
    const record = { record_id: data.id, ...data } as RisikoVektor;
    return enrichLookupFields([record], 'risiko_vektor')[0];
  }
  static async createRisikoVektorEntry(fields: CreateRisikoVektor) {
    return callApi('POST', `/apps/${APP_IDS.RISIKO_VEKTOR}/records`, { fields: cleanFieldsForApi(fields as any, 'risiko_vektor') });
  }
  static async updateRisikoVektorEntry(id: string, fields: Partial<CreateRisikoVektor>) {
    return callApi('PATCH', `/apps/${APP_IDS.RISIKO_VEKTOR}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'risiko_vektor') });
  }
  static async deleteRisikoVektorEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.RISIKO_VEKTOR}/records/${id}`);
  }

  // --- STAKEHOLDER_STAMM ---
  static async getStakeholderStamm(): Promise<StakeholderStamm[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.STAKEHOLDER_STAMM}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as StakeholderStamm[];
    return enrichLookupFields(records, 'stakeholder_stamm');
  }
  static async getStakeholderStammEntry(id: string): Promise<StakeholderStamm | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.STAKEHOLDER_STAMM}/records/${id}`);
    const record = { record_id: data.id, ...data } as StakeholderStamm;
    return enrichLookupFields([record], 'stakeholder_stamm')[0];
  }
  static async createStakeholderStammEntry(fields: CreateStakeholderStamm) {
    return callApi('POST', `/apps/${APP_IDS.STAKEHOLDER_STAMM}/records`, { fields: cleanFieldsForApi(fields as any, 'stakeholder_stamm') });
  }
  static async updateStakeholderStammEntry(id: string, fields: Partial<CreateStakeholderStamm>) {
    return callApi('PATCH', `/apps/${APP_IDS.STAKEHOLDER_STAMM}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'stakeholder_stamm') });
  }
  static async deleteStakeholderStammEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.STAKEHOLDER_STAMM}/records/${id}`);
  }

  // --- MASSNAHMENPLAN_(CAP) ---
  static async getMassnahmenplanCap(): Promise<MassnahmenplanCap[]> {
    const data = await callApi('GET', `/apps/${APP_IDS['MASSNAHMENPLAN_(CAP)']}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as MassnahmenplanCap[];
    return enrichLookupFields(records, 'maßnahmenplan_(cap)');
  }
  static async getMassnahmenplanCapEntry(id: string): Promise<MassnahmenplanCap | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS['MASSNAHMENPLAN_(CAP)']}/records/${id}`);
    const record = { record_id: data.id, ...data } as MassnahmenplanCap;
    return enrichLookupFields([record], 'maßnahmenplan_(cap)')[0];
  }
  static async createMassnahmenplanCapEntry(fields: CreateMassnahmenplanCap) {
    return callApi('POST', `/apps/${APP_IDS['MASSNAHMENPLAN_(CAP)']}/records`, { fields: cleanFieldsForApi(fields as any, 'maßnahmenplan_(cap)') });
  }
  static async updateMassnahmenplanCapEntry(id: string, fields: Partial<CreateMassnahmenplanCap>) {
    return callApi('PATCH', `/apps/${APP_IDS['MASSNAHMENPLAN_(CAP)']}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'maßnahmenplan_(cap)') });
  }
  static async deleteMassnahmenplanCapEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS['MASSNAHMENPLAN_(CAP)']}/records/${id}`);
  }

  // --- ESG_PROFIL ---
  static async getEsgProfil(): Promise<EsgProfil[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_PROFIL}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as EsgProfil[];
    return enrichLookupFields(records, 'esg_profil');
  }
  static async getEsgProfilEntry(id: string): Promise<EsgProfil | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_PROFIL}/records/${id}`);
    const record = { record_id: data.id, ...data } as EsgProfil;
    return enrichLookupFields([record], 'esg_profil')[0];
  }
  static async createEsgProfilEntry(fields: CreateEsgProfil) {
    return callApi('POST', `/apps/${APP_IDS.ESG_PROFIL}/records`, { fields: cleanFieldsForApi(fields as any, 'esg_profil') });
  }
  static async updateEsgProfilEntry(id: string, fields: Partial<CreateEsgProfil>) {
    return callApi('PATCH', `/apps/${APP_IDS.ESG_PROFIL}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'esg_profil') });
  }
  static async deleteEsgProfilEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ESG_PROFIL}/records/${id}`);
  }

  // --- VORFALLMANAGEMENT ---
  static async getVorfallmanagement(): Promise<Vorfallmanagement[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.VORFALLMANAGEMENT}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Vorfallmanagement[];
    return enrichLookupFields(records, 'vorfallmanagement');
  }
  static async getVorfallmanagementEntry(id: string): Promise<Vorfallmanagement | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.VORFALLMANAGEMENT}/records/${id}`);
    const record = { record_id: data.id, ...data } as Vorfallmanagement;
    return enrichLookupFields([record], 'vorfallmanagement')[0];
  }
  static async createVorfallmanagementEntry(fields: CreateVorfallmanagement) {
    return callApi('POST', `/apps/${APP_IDS.VORFALLMANAGEMENT}/records`, { fields: cleanFieldsForApi(fields as any, 'vorfallmanagement') });
  }
  static async updateVorfallmanagementEntry(id: string, fields: Partial<CreateVorfallmanagement>) {
    return callApi('PATCH', `/apps/${APP_IDS.VORFALLMANAGEMENT}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'vorfallmanagement') });
  }
  static async deleteVorfallmanagementEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.VORFALLMANAGEMENT}/records/${id}`);
  }

}