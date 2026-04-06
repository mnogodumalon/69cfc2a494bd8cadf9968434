import type { EsgProfil, MassnahmenplanCap, RisikoVektor, SelbstauskunftSaq, Vorfallmanagement, Whistleblowing, Zertifikatsverwaltung } from './app';

export type EnrichedSelbstauskunftSaq = SelbstauskunftSaq & {
  saq_stakeholderName: string;
};

export type EnrichedWhistleblowing = Whistleblowing & {
  whistle_betroffene_stakeholderName: string;
};

export type EnrichedZertifikatsverwaltung = Zertifikatsverwaltung & {
  zert_stakeholderName: string;
};

export type EnrichedRisikoVektor = RisikoVektor & {
  risiko_stakeholderName: string;
};

export type EnrichedMassnahmenplanCap = MassnahmenplanCap & {
  cap_stakeholderName: string;
  cap_risikovektorName: string;
};

export type EnrichedEsgProfil = EsgProfil & {
  esg_stakeholderName: string;
};

export type EnrichedVorfallmanagement = Vorfallmanagement & {
  incident_betroffene_stakeholderName: string;
};
