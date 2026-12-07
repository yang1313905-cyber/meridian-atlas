/**
 * Core domain types for 经络图志 · JingLuo Atlas.
 * Pure TypeScript — zero DOM/React dependencies.
 */

export type BodyView = 'front' | 'back';

export type BodyRegion =
  | '头面部'
  | '颈肩部'
  | '胸腹部'
  | '腰背部'
  | '上肢部'
  | '下肢部';

export type MeridianId =
  | 'LU'
  | 'LI'
  | 'ST'
  | 'SP'
  | 'HT'
  | 'SI'
  | 'BL'
  | 'KI'
  | 'PC'
  | 'TE'
  | 'GB'
  | 'LR'
  | 'CV'
  | 'GV'
  | 'EX';

export type MeridianCategory =
  | '手三阴'
  | '手三阳'
  | '足三阳'
  | '足三阴'
  | '奇经八脉'
  | '经外奇穴';

export type MeridianPolarity = 'yin' | 'yang' | 'extra';

export type AcupointStandardTier = 'meridian' | 'gb_extra' | 'traditional_extra';

export type VerificationStatus = 'dual_verified' | 'dual_reconciled';

export interface VerificationMeta {
  /** dual_verified: Astra 6.2 & Argon fully aligned; dual_reconciled: minor wording/version differences reconciled against GB/T 12346-2021 & textbooks */
  status: VerificationStatus;
  reconciliationNote?: string;
}

export interface MeridianRecord {
  id: MeridianId;
  code: string;
  altCode?: string;
  nameZh: string;
  shortNameZh: string;
  pinyin: string;
  category: MeridianCategory;
  polarity: MeridianPolarity;
  pathwaySummary: string;
  mainIndications: string[];
  sourceRef: string;
}

export interface AcupressureTechnique {
  method: string;
  postureAndSteps: string;
  intensity: string;
  duration: string;
}

export interface AcupointRecord {
  code: string;
  altCodes: string[];
  nameZh: string;
  aliases: string[];
  pinyin: string;
  meridianId: MeridianId;
  standardTier: AcupointStandardTier;
  specialPointTags: string[];
  bodyRegion: BodyRegion;
  primaryView: BodyView;
  bilateral: boolean;
  isCluster?: boolean;
  standardLocation: string;
  quickFindGuide: string;
  indications: string[];
  acupressure: AcupressureTechnique;
  cautions: string[];
  pregnancyCaution: boolean;
  pregnancyLevel?: 'forbidden' | 'caution' | 'none';
  sources: string[];
  verification: VerificationMeta;
}

export interface SymptomScenario {
  id: string;
  title: string;
  bodyPart: BodyRegion | '全身调理';
  keywords: string[];
  primaryPointCodes: string[];
  secondaryPointCodes: string[];
  rationale: string;
  selfCareTips: string[];
  redFlags: string[];
  sources: string[];
  verification: VerificationMeta;
}

export interface AcupointMapCoord {
  code: string;
  view: BodyView;
  /** Left-side (or midline x=180) coordinate in canonical 360x720 space */
  x: number;
  y: number;
  /** If true, mirrored horizontally around x=180 to draw bilateral point */
  bilateral: boolean;
  /** Optional subtle note when point sits on sole/side/vertex edge */
  surfaceHint?: string;
  /** Optional relative offsets for multi-point cluster acupoints such as 四神聪 EX-HN1 */
  clusterOffsets?: [number, number][];
}

export interface SymptomHighlightMap {
  scenario: SymptomScenario;
  roles: Record<string, 'primary' | 'secondary'>;
}

export interface GlobalSearchResult {
  symptoms: SymptomScenario[];
  acupoints: AcupointRecord[];
  meridians: MeridianRecord[];
}

export interface DataSourceItem {
  id: string;
  badge: string;
  title: string;
  coverage: string;
  detail: string;
}

export interface VerificationAuditSummary {
  researchers: [string, string];
  totalMeridians: number;
  totalAcupoints: number;
  totalScenarios: number;
  dualVerifiedCount: number;
  reconciledCount: number;
  keyReconciliations: string[];
}

export interface DataSourcesInfo {
  moduleTitle: string;
  intro: string;
  sources: DataSourceItem[];
  auditSummary: VerificationAuditSummary;
  disclaimerTitle: string;
  disclaimers: string[];
  updatedNote: string;
}
