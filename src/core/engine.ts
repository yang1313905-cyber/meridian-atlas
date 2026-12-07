/**
 * Pure TypeScript query, search, filter, and highlight engine for 经络图志.
 * Supports dependency injection via `AtlasCatalog` so unit tests can thoroughly
 * verify every search/filter/highlight path even while the production dataset
 * remains locked behind the Astra 6.2 × Argon dual-verification gate.
 */

import {
  DATA_SOURCES_INFO,
  DUAL_VERIFICATION_GATE,
  VERIFIED_ACUPOINT_COORDS,
  VERIFIED_ACUPOINTS,
  VERIFIED_MERIDIANS,
  VERIFIED_SYMPTOM_SCENARIOS,
} from './verifiedDataset';
import type {
  AcupointMapCoord,
  AcupointRecord,
  AcupointStandardTier,
  BodyRegion,
  DataSourcesInfo,
  GlobalSearchResult,
  MeridianId,
  MeridianRecord,
  SymptomHighlightMap,
  SymptomScenario,
} from './types';

export interface AtlasCatalog {
  meridians: MeridianRecord[];
  acupoints: AcupointRecord[];
  scenarios: SymptomScenario[];
  coords: AcupointMapCoord[];
}

export interface AtlasEngine {
  getMeridians: () => MeridianRecord[];
  getMeridianById: (id: MeridianId) => MeridianRecord | undefined;
  getAcupoints: () => AcupointRecord[];
  getAcupointByCode: (code: string) => AcupointRecord | undefined;
  getAcupointsByMeridian: (meridianId: MeridianId) => AcupointRecord[];
  getAcupointsByStandardTier: (tier: AcupointStandardTier) => AcupointRecord[];
  getAcupointsByRegion: (region: BodyRegion) => AcupointRecord[];
  getCoords: () => AcupointMapCoord[];
  getCoordByCode: (code: string) => AcupointMapCoord | undefined;
  getSymptomScenarios: () => SymptomScenario[];
  getSymptomScenarioById: (id: string) => SymptomScenario | undefined;
  getScenariosForAcupoint: (code: string) => SymptomScenario[];
  getSymptomHighlightMap: (scenarioId: string) => SymptomHighlightMap | null;
  searchCatalog: (rawQuery: string) => GlobalSearchResult;
  getStats: () => {
    meridianCount: number;
    acupointCount: number;
    scenarioCount: number;
    isVerifiedReady: boolean;
  };
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

function scoreField(haystack: string, needle: string, weight: number): number {
  const norm = normalizeText(haystack);
  if (!norm || !needle) return 0;
  if (norm === needle) return weight * 3;
  if (norm.startsWith(needle)) return weight * 2;
  if (norm.includes(needle)) return weight;
  return 0;
}

export function createAtlasEngine(catalog: AtlasCatalog): AtlasEngine {
  const meridianMap = new Map<MeridianId, MeridianRecord>(
    catalog.meridians.map((m) => [m.id, m]),
  );

  const acupointByCanonicalCode = new Map<string, AcupointRecord>();
  const acupointByAnyCode = new Map<string, AcupointRecord>();
  for (const pt of catalog.acupoints) {
    acupointByCanonicalCode.set(pt.code.toUpperCase(), pt);
    acupointByAnyCode.set(pt.code.toUpperCase(), pt);
    for (const alt of pt.altCodes) {
      acupointByAnyCode.set(alt.toUpperCase(), pt);
    }
  }

  const coordMap = new Map<string, AcupointMapCoord>(
    catalog.coords.map((c) => [c.code.toUpperCase(), c]),
  );

  const scenarioMap = new Map<string, SymptomScenario>(
    catalog.scenarios.map((s) => [s.id, s]),
  );

  const getAcupointByCode = (code: string): AcupointRecord | undefined =>
    acupointByAnyCode.get(code.trim().toUpperCase());

  return {
    getMeridians: () => catalog.meridians,
    getMeridianById: (id) => meridianMap.get(id),
    getAcupoints: () => catalog.acupoints,
    getAcupointByCode,
    getAcupointsByMeridian: (meridianId) =>
      catalog.acupoints.filter((pt) => pt.meridianId === meridianId),
    getAcupointsByStandardTier: (tier) =>
      catalog.acupoints.filter((pt) => pt.standardTier === tier),
    getAcupointsByRegion: (region) =>
      catalog.acupoints.filter((pt) => pt.bodyRegion === region),
    getCoords: () => catalog.coords,
    getCoordByCode: (code) => {
      const pt = getAcupointByCode(code);
      const key = (pt?.code ?? code).trim().toUpperCase();
      return coordMap.get(key);
    },
    getSymptomScenarios: () => catalog.scenarios,
    getSymptomScenarioById: (id) => scenarioMap.get(id),
    getScenariosForAcupoint: (code) => {
      const canonical = getAcupointByCode(code)?.code ?? code;
      return catalog.scenarios.filter(
        (s) =>
          s.primaryPointCodes.includes(canonical) ||
          s.secondaryPointCodes.includes(canonical),
      );
    },
    getSymptomHighlightMap: (scenarioId) => {
      const scenario = scenarioMap.get(scenarioId);
      if (!scenario) return null;
      const roles: Record<string, 'primary' | 'secondary'> = {};
      for (const code of scenario.secondaryPointCodes) {
        const canonical = getAcupointByCode(code)?.code ?? code;
        roles[canonical] = 'secondary';
      }
      for (const code of scenario.primaryPointCodes) {
        const canonical = getAcupointByCode(code)?.code ?? code;
        roles[canonical] = 'primary';
      }
      return { scenario, roles };
    },
    searchCatalog: (rawQuery) => {
      const needle = normalizeText(rawQuery);
      if (!needle) {
        return { symptoms: [], acupoints: [], meridians: [] };
      }

      const symptoms = catalog.scenarios
        .map((scenario) => {
          let score = 0;
          score += scoreField(scenario.title, needle, 20);
          score += scoreField(scenario.bodyPart, needle, 12);
          for (const kw of scenario.keywords) {
            score += scoreField(kw, needle, 18);
          }
          score += scoreField(scenario.rationale, needle, 5);
          return { scenario, score };
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((item) => item.scenario);

      const acupoints = catalog.acupoints
        .map((pt) => {
          let score = 0;
          score += scoreField(pt.nameZh, needle, 26);
          score += scoreField(pt.code, needle, 24);
          score += scoreField(pt.pinyin, needle, 16);
          score += scoreField(pt.bodyRegion, needle, 8);
          for (const alt of pt.altCodes) score += scoreField(alt, needle, 20);
          for (const alias of pt.aliases) score += scoreField(alias, needle, 22);
          for (const tag of pt.specialPointTags) score += scoreField(tag, needle, 12);
          for (const ind of pt.indications) score += scoreField(ind, needle, 14);
          score += scoreField(pt.standardLocation, needle, 6);
          return { pt, score };
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((item) => item.pt);

      const meridians = catalog.meridians
        .map((m) => {
          let score = 0;
          score += scoreField(m.nameZh, needle, 22);
          score += scoreField(m.shortNameZh, needle, 20);
          score += scoreField(m.code, needle, 20);
          if (m.altCode) score += scoreField(m.altCode, needle, 18);
          score += scoreField(m.pinyin, needle, 12);
          for (const ind of m.mainIndications) score += scoreField(ind, needle, 8);
          return { m, score };
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((item) => item.m);

      return { symptoms, acupoints, meridians };
    },
    getStats: () => ({
      meridianCount: catalog.meridians.length,
      acupointCount: catalog.acupoints.length,
      scenarioCount: catalog.scenarios.length,
      isVerifiedReady:
        catalog.meridians.length > 0 &&
        catalog.acupoints.length > 0 &&
        catalog.scenarios.length > 0,
    }),
  };
}

export const defaultAtlasEngine = createAtlasEngine({
  meridians: VERIFIED_MERIDIANS,
  acupoints: VERIFIED_ACUPOINTS,
  scenarios: VERIFIED_SYMPTOM_SCENARIOS,
  coords: VERIFIED_ACUPOINT_COORDS,
});

export function getDataSourcesInfo(): DataSourcesInfo {
  return DATA_SOURCES_INFO;
}

export function getDualVerificationGate() {
  return DUAL_VERIFICATION_GATE;
}

/**
 * Return a clean, standard-faithful code label for user-facing UI.
 * Never leaks synthetic internal IDs (GB-ANMIAN, TRAD-MINGYAN, TRAD-FENGYAN).
 */
export function formatAcupointDisplayCode(pt: Pick<AcupointRecord, 'code' | 'standardTier'>): string {
  if (pt.code === 'GB-ANMIAN') return '2021国标新增';
  if (pt.standardTier === 'traditional_extra' || pt.code.startsWith('TRAD-')) {
    return '古籍奇穴';
  }
  return pt.code;
}

/**
 * Standard-accurate label for the acupoint's location heading.
 */
export function getAcupointLocationHeading(
  pt: Pick<AcupointRecord, 'standardTier'>,
): string {
  if (pt.standardTier === 'traditional_extra') return '古籍/文献定位：';
  if (pt.standardTier === 'gb_extra') return '国标定位（GB/T 40997-2021）：';
  return '国标定位（GB/T 12346-2021）：';
}

export interface RhythmPadPolicy {
  enabled: boolean;
  disabledReason?: string;
}

const EMERGENCY_LOCKED_CODES = new Set(['GV26', 'EX-UE11']);
const NO_SUSTAINED_PRESSURE_REGEX = /勿点压|勿持续压迫|禁止.*压迫|严禁.*长时间压迫|仅接触皮肤/;

/**
 * Determine whether an acupoint is safe to pair with the sustained-press breathing rhythm guide.
 * Emergency points (GV26, EX-UE11) and vessel/nerve delicate points forbidding sustained pressing
 * (such as BL40 委中, LU9 太渊, LR3 太冲) disable the sustained-press rhythm pad with an explicit notice.
 */
export function getRhythmPadPolicy(pt: AcupointRecord): RhythmPadPolicy {
  if (EMERGENCY_LOCKED_CODES.has(pt.code)) {
    return {
      enabled: false,
      disabledReason: `安全说明：${pt.nameZh}不提供按压节律跟练；遇昏迷、晕厥或无反应请立即拨打 120 并观察呼吸（仅确认无反应且无正常呼吸时启动 CPR），居家严禁自行刺络放血。`,
    };
  }

  const combinedSafetyText = [
    pt.acupressure.method,
    pt.acupressure.postureAndSteps,
    pt.acupressure.intensity,
    ...pt.cautions,
  ].join(' ');

  if (pt.code === 'BL40' || NO_SUSTAINED_PRESSURE_REGEX.test(combinedSafetyText)) {
    return {
      enabled: false,
      disabledReason: `解剖安全说明：${pt.nameZh}邻近浅表血管或神经，明确不宜持续停按或点压，已自动关闭“缓沉停按”呼吸节律跟练；请严格遵循上方轻柔手法与禁忌提示。`,
    };
  }

  return { enabled: true };
}

/**
 * Compute per-pin non-stealing SVG hit radii for a given view so clicking ANY pin's exact center
 * (including bilateral mirror pins and EX-HN1 4-point cluster offsets) can NEVER be intercepted
 * by a neighbor pin rendered later in SVG DOM order.
 */
export function computeSafePinHitRadii(
  coords: AcupointMapCoord[],
  view: 'front' | 'back',
  maxRadius = 9.2,
  minRadius = 3.2,
): Map<string, number> {
  const viewCoords = coords.filter((c) => c.view === view);
  const expanded: { code: string; x: number; y: number }[] = [];

  for (const c of viewCoords) {
    if (c.clusterOffsets && c.clusterOffsets.length > 0) {
      for (const [dx, dy] of c.clusterOffsets) {
        expanded.push({ code: c.code, x: c.x + dx, y: c.y + dy });
      }
    } else if (c.bilateral && c.x !== 180) {
      expanded.push({ code: c.code, x: c.x, y: c.y });
      expanded.push({ code: c.code, x: 360 - c.x, y: c.y });
    } else {
      expanded.push({ code: c.code, x: c.x, y: c.y });
    }
  }

  const radii = new Map<string, number>();
  for (const c of viewCoords) {
    const ownPoints = expanded.filter((p) => p.code === c.code);
    let minDist = Infinity;
    for (const own of ownPoints) {
      for (const other of expanded) {
        if (other.code === c.code) continue;
        const d = Math.hypot(own.x - other.x, own.y - other.y);
        if (d < minDist) minDist = d;
      }
    }
    const safeR = Math.min(maxRadius, Math.max(minRadius, Number((minDist * 0.46).toFixed(2))));
    radii.set(c.code, safeR);
  }
  return radii;
}
