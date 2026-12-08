import { describe, expect, it } from 'vitest';
import {
  computeSafePinHitRadii,
  defaultAtlasEngine,
  formatAcupointDisplayCode,
  getAcupointLocationHeading,
  getDataSourcesInfo,
  getDualVerificationGate,
  getRhythmPadPolicy,
} from '../engine';
import { BODY_SILHOUETTE_PATH, BODY_VIEWBOX, mirrorX } from '../../anatomy/bodyGeometry';
import { ACUPOINT_LOCAL_DIAGRAMS, SCENE_IMAGE_MAP } from '../../components/AcupointLocalDiagram';
import panelSource from '../../components/AcupointDetailPanel.tsx?raw';

describe('Dual-Verified 71-Acupoint TCM Knowledge Base Integrity', () => {
  it('confirms both Astra 6.2 and Argon completed independent research across all 71 points', () => {
    const gate = getDualVerificationGate();
    const stats = defaultAtlasEngine.getStats();

    expect(gate.state).toBe('verified');
    expect(gate.argonStatus).toBe('completed');
    expect(gate.astraStatus).toBe('completed');
    expect(stats.isVerifiedReady).toBe(true);
    expect(stats.meridianCount).toBe(15);
    expect(stats.acupointCount).toBe(71);
    expect(stats.scenarioCount).toBe(20);
  });

  it('strictly separates standard tiers (48 meridian, 21 GB/T 40997-2021 extra, 2 traditional extra)', () => {
    const meridians = defaultAtlasEngine.getAcupointsByStandardTier('meridian');
    const gbExtras = defaultAtlasEngine.getAcupointsByStandardTier('gb_extra');
    const tradExtras = defaultAtlasEngine.getAcupointsByStandardTier('traditional_extra');

    expect(meridians).toHaveLength(48);
    expect(gbExtras).toHaveLength(21);
    expect(tradExtras).toHaveLength(2);
    expect(tradExtras.map((p) => p.nameZh).sort()).toEqual(['凤眼', '明眼']);

    // 安眠 confirmed GB/T 40997-2021 addition without fabricating WHO EX-HN code
    const anmian = defaultAtlasEngine.getAcupointByCode('GB-ANMIAN');
    expect(anmian?.nameZh).toBe('安眠');
    expect(anmian?.standardTier).toBe('gb_extra');

    // 大骨空 reflects 2021 revision consistently across location, quickFind, and acupressure steps
    const dagukong = defaultAtlasEngine.getAcupointByCode('EX-UE5')!;
    expect(dagukong.nameZh).toBe('大骨空');
    expect(dagukong.standardTier).toBe('gb_extra');
    expect(dagukong.standardLocation).toContain('掌指关节');
    expect(dagukong.quickFindGuide).toContain('掌指关节');
    expect(dagukong.acupressure.postureAndSteps).toContain('掌指关节');
    expect(dagukong.acupressure.postureAndSteps).not.toContain('指间关节');
    expect(dagukong.acupressure.method).not.toContain('艾灸');
    expect(dagukong.aliases).toContain('大空');

    // Display codes & location headings never leak synthetic IDs or mislabel traditional points
    expect(formatAcupointDisplayCode(anmian!)).toBe('2021国标新增');
    expect(formatAcupointDisplayCode(defaultAtlasEngine.getAcupointByCode('TRAD-MINGYAN')!)).toBe(
      '古籍奇穴',
    );
    expect(formatAcupointDisplayCode(dagukong)).toBe('EX-UE5');
    expect(getAcupointLocationHeading(defaultAtlasEngine.getAcupointByCode('TRAD-MINGYAN')!)).toBe(
      '古籍/文献定位：',
    );
    expect(getAcupointLocationHeading(defaultAtlasEngine.getAcupointByCode('TRAD-FENGYAN')!)).toBe(
      '古籍/文献定位：',
    );
    expect(getAcupointLocationHeading(dagukong)).toContain('GB/T 40997-2021');
  });

  it('validates completeness and meridian references across all 71 acupoints', () => {
    const meridians = defaultAtlasEngine.getMeridians();
    const meridianIds = new Set(meridians.map((m) => m.id));
    const acupoints = defaultAtlasEngine.getAcupoints();
    const seenCodes = new Set<string>();

    expect(acupoints).toHaveLength(71);
    for (const pt of acupoints) {
      expect(seenCodes.has(pt.code)).toBe(false);
      seenCodes.add(pt.code);
      expect(meridianIds.has(pt.meridianId)).toBe(true);
      expect(pt.standardLocation.trim().length).toBeGreaterThan(5);
      expect(pt.quickFindGuide.trim().length).toBeGreaterThan(5);
      expect(pt.indications.length).toBeGreaterThan(0);
      expect(pt.acupressure.method.trim().length).toBeGreaterThan(1);
      expect(pt.acupressure.postureAndSteps.trim().length).toBeGreaterThan(5);
      expect(pt.acupressure.intensity.trim().length).toBeGreaterThan(3);
      expect(pt.acupressure.duration.trim().length).toBeGreaterThan(3);
      expect(pt.cautions.length).toBeGreaterThan(0);
      expect(pt.sources.length).toBeGreaterThan(0);
    }
  });

  it('validates 1:1 anatomical coordinate mapping, view sync, bounds, and EX-HN1 vs GV20 separation', () => {
    const acupoints = defaultAtlasEngine.getAcupoints();
    const coords = defaultAtlasEngine.getCoords();

    expect(coords).toHaveLength(71);
    for (const pt of acupoints) {
      const coord = defaultAtlasEngine.getCoordByCode(pt.code);
      expect(coord, `Missing coordinate for ${pt.code}`).toBeDefined();
      expect(coord!.view).toBe(pt.primaryView);
      expect(coord!.bilateral).toBe(pt.bilateral);
      expect(coord!.x).toBeGreaterThanOrEqual(38);
      expect(coord!.x).toBeLessThanOrEqual(180);
      expect(coord!.y).toBeGreaterThanOrEqual(24);
      expect(coord!.y).toBeLessThanOrEqual(704);
      if (!pt.bilateral) {
        expect(coord!.x).toBe(BODY_VIEWBOX.centerX);
      }
    }

    // Mathematical non-stealing hit-test invariant: for EVERY pin pair on front & back views,
    // no neighbor's hit circle may ever cover another pin's exact center.
    for (const view of ['front', 'back'] as const) {
      const radii = computeSafePinHitRadii(coords, view);
      const viewCoords = coords.filter((c) => c.view === view);
      const expanded: { code: string; x: number; y: number }[] = [];
      for (const c of viewCoords) {
        if (c.clusterOffsets && c.clusterOffsets.length > 0) {
          for (const [dx, dy] of c.clusterOffsets) {
            expanded.push({ code: c.code, x: c.x + dx, y: c.y + dy });
          }
        } else if (c.bilateral && c.x !== 180) {
          expanded.push({ code: c.code, x: c.x, y: c.y });
          expanded.push({ code: c.code, x: mirrorX(c.x), y: c.y });
        } else {
          expanded.push({ code: c.code, x: c.x, y: c.y });
        }
      }
      for (const a of expanded) {
        for (const b of expanded) {
          if (a.code === b.code) continue;
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          const rb = radii.get(b.code)!;
          expect(
            dist,
            `${view}: ${b.code} hitRadius (${rb}) must not cover ${a.code} center (dist=${dist.toFixed(2)})`,
          ).toBeGreaterThan(rb);
        }
      }
    }
  });

  it('reconciles 印堂 across GB/T 12346-2021 (GV24+), GB/T 12346-2006 (GV29), and extra-point (EX-HN3)', () => {
    const by2021 = defaultAtlasEngine.getAcupointByCode('GV24+');
    expect(by2021?.nameZh).toBe('印堂');
    expect(by2021?.meridianId).toBe('GV');
    expect(defaultAtlasEngine.getAcupointByCode('GV29')?.code).toBe('GV24+');
    expect(defaultAtlasEngine.getAcupointByCode('EX-HN3')?.code).toBe('GV24+');
    expect(defaultAtlasEngine.getAcupointByCode('DU29')?.code).toBe('GV24+');
  });

  it('enforces pregnancy & modern emergency-first safety guardrails across all 71 acupoints and 20 scenarios', () => {
    const forbidden = [
      'LI4',
      'SP6',
      'BL60',
      'GB21',
      'ST25',
      'CV4',
      'CV6',
      'CV12',
      'EX-UE11',
      'EX-B8',
    ];
    const caution = [
      'SP4',
      'SP10',
      'LR3',
      'BL23',
      'EX-UE7',
      'EX-UE9',
      'EX-B2',
      'EX-B7',
      'EX-LE10',
    ];

    for (const code of forbidden) {
      const pt = defaultAtlasEngine.getAcupointByCode(code);
      expect(pt?.pregnancyLevel, `${code} must be forbidden`).toBe('forbidden');
    }
    for (const code of caution) {
      const pt = defaultAtlasEngine.getAcupointByCode(code);
      expect(pt?.pregnancyLevel, `${code} must be caution`).toBe('caution');
    }

    // Modern emergency-first distinction for GV26 (水沟) and EX-UE11 (十宣):
    // no layperson pulse-check prerequisite, explicit 120 + normal-breathing vs CPR branch, no home bloodletting
    for (const code of ['GV26', 'EX-UE11']) {
      const pt = defaultAtlasEngine.getAcupointByCode(code)!;
      const stepAndCautionText = JSON.stringify({
        acupressure: pt.acupressure,
        cautions: pt.cautions,
        verification: pt.verification,
      });
      expect(stepAndCautionText).toContain('120');
      expect(stepAndCautionText).toContain('无正常呼吸');
      expect(stepAndCautionText).toContain('仍有正常呼吸');
      expect(stepAndCautionText).not.toContain('脉搏');
      expect(pt.cautions.join(' ')).toContain('120');
      expect(pt.cautions.join(' ')).not.toContain('脉搏');
      expect(getRhythmPadPolicy(pt).enabled).toBe(false);
    }
    const shixuan = defaultAtlasEngine.getAcupointByCode('EX-UE11')!;
    expect(shixuan.specialPointTags).not.toContain('醒神开窍急救穴');
    expect(shixuan.cautions.join(' ')).toContain('放血');

    // Rhythm-pad safety policy: vessel/nerve non-sustained-pressure points must be disabled, normal points enabled
    expect(getRhythmPadPolicy(defaultAtlasEngine.getAcupointByCode('BL40')!).enabled).toBe(false);
    expect(getRhythmPadPolicy(defaultAtlasEngine.getAcupointByCode('LU9')!).enabled).toBe(false);
    expect(getRhythmPadPolicy(defaultAtlasEngine.getAcupointByCode('LR3')!).enabled).toBe(false);
    expect(getRhythmPadPolicy(defaultAtlasEngine.getAcupointByCode('ST36')!).enabled).toBe(true);
    expect(getRhythmPadPolicy(defaultAtlasEngine.getAcupointByCode('EX-UE5')!).enabled).toBe(true);

    // No acupoint across all 71 may contradict broken/red/swollen skin prohibitions or enable rhythm pad when forbidding pressure
    for (const pt of defaultAtlasEngine.getAcupoints()) {
      for (const c of pt.cautions) {
        const hasContradiction =
          /(破损|红肿|热痛|发炎|急性肿|急性扭伤|积液)/.test(c) &&
          /(轻揉|轻按|点按|轻抚|轻推|减轻按压力度|减少局部重按)/.test(c);
        expect(hasContradiction, `Contradictory caution on ${pt.code}: ${c}`).toBe(false);
      }
      if (/勿点压|勿持续压迫|禁止.*压迫|严禁.*长时间压迫|仅接触皮肤/.test(pt.cautions.join(' '))) {
        expect(
          getRhythmPadPolicy(pt).enabled,
          `${pt.code} forbids sustained pressure so rhythm pad must be disabled`,
        ).toBe(false);
      }
    }

    // Scenario red-flag & self-care applicability qualifiers (stiff neck, headache, acute redness/swelling)
    for (const sc of defaultAtlasEngine.getSymptomScenarios()) {
      expect(
        sc.selfCareTips.some(
          (t) => /(破损|红肿发热|红肿热痛)/.test(t) && /(轻揉|按揉|点按)/.test(t),
        ),
        `Scenario ${sc.id} must not advise rubbing during acute redness/swelling/fever`,
      ).toBe(false);
      expect(sc.selfCareTips.join(' '), `Scenario ${sc.id} must not leak obsolete GV29`).not.toContain(
        'GV29',
      );
    }

    const stiffNeck = defaultAtlasEngine.getSymptomScenarioById('stiff_neck_restricted_turning')!;
    expect(stiffNeck.selfCareTips.join(' ')).toContain('仅限无发热');

    const headache = defaultAtlasEngine.getSymptomScenarioById('headache_migraine')!;
    expect(headache.selfCareTips.join(' ')).toContain('产科就医');
    expect(headache.selfCareTips.join(' ')).not.toContain('可仅轻揉太阳');

    // Detail panel must render scenario redFlags BEFORE recommended points & selfCareTips
    const redFlagsIdx = panelSource.indexOf('activeScenario.redFlags.length > 0');
    const primaryPtsIdx = panelSource.indexOf('activeScenario.primaryPointCodes.map');
    const selfCareIdx = panelSource.indexOf('activeScenario.selfCareTips.length > 0');
    expect(redFlagsIdx).toBeGreaterThan(-1);
    expect(redFlagsIdx).toBeLessThan(primaryPtsIdx);
    expect(primaryPtsIdx).toBeLessThan(selfCareIdx);
  });

  it('supports colloquial symptom & extra-point alias search (大空 / 明眼 / 凤眼 / 落枕穴 / 安眠)', () => {
    expect(defaultAtlasEngine.searchCatalog('大空').acupoints.some((p) => p.code === 'EX-UE5')).toBe(
      true,
    );
    expect(
      defaultAtlasEngine.searchCatalog('明眼').acupoints.some((p) => p.code === 'TRAD-MINGYAN'),
    ).toBe(true);
    expect(
      defaultAtlasEngine.searchCatalog('凤眼').acupoints.some((p) => p.code === 'TRAD-FENGYAN'),
    ).toBe(true);
    expect(
      defaultAtlasEngine.searchCatalog('落枕穴').acupoints.some((p) => p.code === 'EX-UE8'),
    ).toBe(true);
    expect(
      defaultAtlasEngine.searchCatalog('安眠').acupoints.some((p) => p.code === 'GB-ANMIAN'),
    ).toBe(true);

    const eye = defaultAtlasEngine.getSymptomScenarioById('eye_fatigue_dryness')!;
    expect(eye.secondaryPointCodes).toContain('EX-UE5');
    expect(eye.secondaryPointCodes).toContain('TRAD-MINGYAN');
    expect(eye.secondaryPointCodes).toContain('TRAD-FENGYAN');
  });

  it('maps all 71 verified acupoints 1:1 to a real Song Gongbi close-up plate inside 400x300 viewBox', () => {
    const acupoints = defaultAtlasEngine.getAcupoints();
    for (const pt of acupoints) {
      const spec = ACUPOINT_LOCAL_DIAGRAMS[pt.code];
      expect(spec, `Missing local Gongbi diagram for ${pt.code}`).toBeDefined();
      expect(
        SCENE_IMAGE_MAP[spec.scene]?.src,
        `Scene ${spec.scene} for ${pt.code} must use a real Gongbi plate (no vector fallback)`,
      ).toBeTruthy();
      expect(spec.target.x).toBeGreaterThanOrEqual(40);
      expect(spec.target.x).toBeLessThanOrEqual(360);
      expect(spec.target.y).toBeGreaterThanOrEqual(20);
      expect(spec.target.y).toBeLessThanOrEqual(290);
      expect(spec.measureLabel.trim().length).toBeGreaterThan(4);
    }
    expect(Object.keys(SCENE_IMAGE_MAP)).toHaveLength(15);
    expect(ACUPOINT_LOCAL_DIAGRAMS['EX-HN1'].clusterOffsets).toHaveLength(4);
    // Dedicated foot & ankle anatomical plates (zero generic placeholder)
    expect(ACUPOINT_LOCAL_DIAGRAMS['SP6'].scene).toBe('ankle_medial');
    expect(ACUPOINT_LOCAL_DIAGRAMS['SP6'].guidePoint?.label).toBe('内踝尖');
    expect(ACUPOINT_LOCAL_DIAGRAMS['KI3'].scene).toBe('ankle_medial');
    expect(ACUPOINT_LOCAL_DIAGRAMS['LR3'].scene).toBe('foot_dorsum');
    expect(ACUPOINT_LOCAL_DIAGRAMS['KI1'].scene).toBe('foot_sole');
    expect(ACUPOINT_LOCAL_DIAGRAMS['BL60'].scene).toBe('ankle_lateral');
  });

  it('publishes authoritative standards catalog and mirrors coordinates across centerline x=180', () => {
    const info = getDataSourcesInfo();
    expect(info.auditSummary.totalAcupoints).toBe(71);
    expect(BODY_VIEWBOX.centerX).toBe(180);
    expect(BODY_SILHOUETTE_PATH.startsWith('M 180 24')).toBe(true);
    expect(mirrorX(64)).toBe(296);
  });
});
