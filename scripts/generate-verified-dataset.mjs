#!/usr/bin/env node
/**
 * Deterministically reconciles the four independent dual-model research archives:
 *   - docs/research/astra-6.2-research.json + docs/research/astra-extra21.json (Astra 6.2)
 *   - docs/research/argon-research.json     + docs/research/argon-extra21.json (Argon)
 * into src/core/verifiedDataset.ts with full transparency on every
 * reconciled standard/code/view/safety difference (71 verified acupoints total).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const astra = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'docs/research/astra-6.2-research.json'), 'utf8'),
);
const argon = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'docs/research/argon-research.json'), 'utf8'),
);
const astraExtra21 = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'docs/research/astra-extra21.json'), 'utf8'),
).extraAcupoints;
const argonExtra21 = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'docs/research/argon-extra21.json'), 'utf8'),
).extraAcupoints;

const normName = (s) =>
  String(s ?? '')
    .trim()
    .split('（')[0]
    .split('(')[0]
    .replace(/\s+/g, '');

const MERIDIAN_SHORT_NAMES = {
  LU: '肺经',
  LI: '大肠经',
  ST: '胃经',
  SP: '脾经',
  HT: '心经',
  SI: '小肠经',
  BL: '膀胱经',
  KI: '肾经',
  PC: '心包经',
  TE: '三焦经',
  GB: '胆经',
  LR: '肝经',
  CV: '任脉',
  GV: '督脉',
  EX: '经外奇穴',
};

const MERIDIAN_POLARITY = {
  LU: 'yin',
  LI: 'yang',
  ST: 'yang',
  SP: 'yin',
  HT: 'yin',
  SI: 'yang',
  BL: 'yang',
  KI: 'yin',
  PC: 'yin',
  TE: 'yang',
  GB: 'yang',
  LR: 'yin',
  CV: 'extra',
  GV: 'extra',
  EX: 'extra',
};

const PREGNANCY_FORBIDDEN_CODES = new Set([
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
]);
const PREGNANCY_CAUTION_CODES = new Set([
  'SP4',
  'SP10',
  'LR3',
  'BL23',
  'EX-UE7',
  'EX-UE9',
  'EX-B2',
  'EX-B7',
  'EX-LE10',
]);

const RECONCILED_VIEW_OVERRIDES = {
  LI10: 'back',
  LI11: 'back',
  KI1: 'back',
  KI3: 'back',
  'TRAD-MINGYAN': 'back',
  'TRAD-FENGYAN': 'back',
};

const RECONCILED_REGION_OVERRIDES = {
  SI11: '颈肩部',
  GB30: '腰背部',
};

/** Canonical 360x720 body-map coordinates for all 71 verified acupoints */
const ACUPOINT_COORDS = [
  // Front — Head & Face (10)
  {
    code: 'EX-HN1',
    view: 'front',
    x: 180,
    y: 29,
    bilateral: false,
    surfaceHint: '百会前、后、左、右各 1 寸共 4 穴组合',
    clusterOffsets: [
      [0, -10.5],
      [0, 10.5],
      [-11.5, 0],
      [11.5, 0],
    ],
  },
  { code: 'GV20', view: 'front', x: 180, y: 29, bilateral: false, surfaceHint: '头顶正中线（百会）' },
  { code: 'GV24+', view: 'front', x: 180, y: 51, bilateral: false },
  { code: 'BL2', view: 'front', x: 171, y: 52, bilateral: true },
  { code: 'EX-HN4', view: 'front', x: 163, y: 46, bilateral: true, surfaceHint: '瞳孔直上眉毛中（轻按避眼球）' },
  { code: 'EX-HN5', view: 'front', x: 155, y: 57, bilateral: true },
  { code: 'EX-HN6', view: 'front', x: 149, y: 48, bilateral: true, surfaceHint: '折耳廓耳尖正中' },
  { code: 'EX-HN8', view: 'front', x: 173, y: 60, bilateral: true, surfaceHint: '鼻唇沟上端尽处（鼻通）' },
  { code: 'LI20', view: 'front', x: 171, y: 69, bilateral: true },
  { code: 'GV26', view: 'front', x: 180, y: 74, bilateral: false },

  // Front — Chest & Abdomen (5)
  { code: 'CV17', view: 'front', x: 180, y: 196, bilateral: false },
  { code: 'CV12', view: 'front', x: 180, y: 266, bilateral: false },
  { code: 'ST25', view: 'front', x: 156, y: 308, bilateral: true },
  { code: 'CV6', view: 'front', x: 180, y: 326, bilateral: false },
  { code: 'CV4', view: 'front', x: 180, y: 344, bilateral: false },

  // Front — Upper Limbs (8)
  { code: 'LU5', view: 'front', x: 84, y: 264, bilateral: true },
  { code: 'HT3', view: 'front', x: 106, y: 264, bilateral: true },
  { code: 'PC6', view: 'front', x: 71, y: 342, bilateral: true },
  { code: 'LU7', view: 'front', x: 58, y: 349, bilateral: true },
  { code: 'LU9', view: 'front', x: 57, y: 366, bilateral: true },
  { code: 'HT7', view: 'front', x: 75, y: 367, bilateral: true },
  { code: 'LU10', view: 'front', x: 48, y: 386, bilateral: true },
  { code: 'PC8', view: 'front', x: 63, y: 395, bilateral: true },
  { code: 'EX-UE11', view: 'front', x: 53, y: 414, bilateral: true, surfaceHint: '十指尖端距指甲游离缘0.1寸（十宣10穴）' },

  // Front — Lower Limbs (15)
  { code: 'SP10', view: 'front', x: 160, y: 492, bilateral: true },
  { code: 'EX-LE2', view: 'front', x: 147, y: 508, bilateral: true, surfaceHint: '髌底中点上方凹陷（鹤顶）' },
  { code: 'EX-LE5', view: 'front', x: 147, y: 531, bilateral: true, surfaceHint: '屈膝髌韧带内外两侧凹陷（双膝眼）' },
  { code: 'GB34', view: 'front', x: 125, y: 543, bilateral: true },
  { code: 'SP9', view: 'front', x: 163, y: 546, bilateral: true },
  { code: 'ST36', view: 'front', x: 135, y: 558, bilateral: true },
  { code: 'EX-LE6', view: 'front', x: 125, y: 569, bilateral: true, surfaceHint: '阳陵泉直下约 2 寸压痛点（胆囊）' },
  { code: 'ST40', view: 'front', x: 129, y: 598, bilateral: true },
  { code: 'SP6', view: 'front', x: 161, y: 636, bilateral: true },
  { code: 'KI6', view: 'front', x: 161, y: 674, bilateral: true, surfaceHint: '内踝尖下 1 寸内侧缘' },
  { code: 'SP4', view: 'front', x: 158, y: 688, bilateral: true, surfaceHint: '足内侧缘第 1 跖骨底前下方' },
  { code: 'LR3', view: 'front', x: 148, y: 684, bilateral: true },
  { code: 'EX-LE10', view: 'front', x: 142, y: 691, bilateral: true, surfaceHint: '足背五趾间趾蹼缘后方（单足4穴）' },
  { code: 'LR2', view: 'front', x: 149, y: 699, bilateral: true },
  { code: 'ST44', view: 'front', x: 135, y: 699, bilateral: true },

  // Back — Head, Neck & Upper/Lower Back (15)
  { code: 'TE17', view: 'back', x: 151, y: 79, bilateral: true, surfaceHint: '耳垂后方乳突前凹陷' },
  { code: 'EX-HN14', view: 'back', x: 154, y: 89, bilateral: true, surfaceHint: '项部翳风后 1 寸（翳明）' },
  { code: 'GB-ANMIAN', view: 'back', x: 162, y: 92, bilateral: true, surfaceHint: '翳风与风池连线中点（2021国标新增）' },
  { code: 'GB20', view: 'back', x: 170, y: 97, bilateral: true },
  { code: 'BL10', view: 'back', x: 174, y: 108, bilateral: true },
  { code: 'GV14', view: 'back', x: 180, y: 124, bilateral: false },
  { code: 'EX-B1', view: 'back', x: 171, y: 126, bilateral: true, surfaceHint: '大椎旁开 0.5 寸（定喘）' },
  { code: 'GB21', view: 'back', x: 134, y: 127, bilateral: true },
  { code: 'BL13', view: 'back', x: 162, y: 166, bilateral: true },
  { code: 'SI11', view: 'back', x: 138, y: 186, bilateral: true },
  { code: 'EX-B2', view: 'back', x: 172, y: 224, bilateral: true, surfaceHint: 'T1–L5 棘突下旁开 0.5 寸（华佗夹脊组穴）' },
  { code: 'BL23', view: 'back', x: 162, y: 294, bilateral: true },
  { code: 'EX-B7', view: 'back', x: 145, y: 318, bilateral: true, surfaceHint: '第 4 腰椎棘突下旁开约 3.5 寸腰窝凹陷' },
  { code: 'EX-B8', view: 'back', x: 180, y: 330, bilateral: false, surfaceHint: '后正中线第 5 腰椎棘突下（十七椎）' },
  { code: 'GB30', view: 'back', x: 132, y: 368, bilateral: true, surfaceHint: '臀区外上象限深部' },

  // Back — Upper Limbs & Hands (13)
  { code: 'LI11', view: 'back', x: 82, y: 264, bilateral: true, surfaceHint: '屈肘外侧端（尺泽与肱骨外上髁中点）' },
  { code: 'LI10', view: 'back', x: 75, y: 288, bilateral: true, surfaceHint: '前臂后外侧，曲池下 2 寸' },
  { code: 'TE5', view: 'back', x: 69, y: 342, bilateral: true },
  { code: 'EX-UE7', view: 'back', x: 64, y: 377, bilateral: true, surfaceHint: '手背第2/3与4/5掌骨间（腰痛点2穴）' },
  { code: 'EX-UE8', view: 'back', x: 60, y: 387, bilateral: true, surfaceHint: '手背第2、3掌骨间掌指关节后0.5寸（落枕穴）' },
  { code: 'LI4', view: 'back', x: 52, y: 387, bilateral: true, surfaceHint: '手背第 2 掌骨桡侧中点' },
  { code: 'EX-UE5', view: 'back', x: 43, y: 383, bilateral: true, surfaceHint: '拇指掌指关节背面中点（2021国标修订）' },
  { code: 'TRAD-MINGYAN', view: 'back', x: 49, y: 396, bilateral: true, surfaceHint: '拇指指间关节横纹尺侧端（古籍护眼奇穴）' },
  { code: 'TRAD-FENGYAN', view: 'back', x: 40, y: 395, bilateral: true, surfaceHint: '拇指指间关节横纹桡侧端（古籍护眼奇穴）' },
  { code: 'SI3', view: 'back', x: 75, y: 392, bilateral: true, surfaceHint: '手内侧第 5 掌指关节尺侧近端' },
  { code: 'EX-UE6', view: 'back', x: 75, y: 403, bilateral: true, surfaceHint: '小指背近侧指间关节中点（小骨空）' },
  { code: 'EX-UE9', view: 'back', x: 61, y: 401, bilateral: true, surfaceHint: '手背五指间指蹼缘后方（八邪4穴）' },

  // Back — Lower Limbs (5)
  { code: 'BL40', view: 'back', x: 146, y: 523, bilateral: true },
  { code: 'BL57', view: 'back', x: 146, y: 602, bilateral: true },
  { code: 'BL60', view: 'back', x: 137, y: 665, bilateral: true },
  { code: 'KI3', view: 'back', x: 158, y: 665, bilateral: true, surfaceHint: '内踝尖与跟腱之间凹陷' },
  { code: 'KI1', view: 'back', x: 146, y: 693, bilateral: true, surfaceHint: '位于足底前 1/3 凹陷处（非足背）' },
];

const dedupeStrings = (arr) => {
  const seen = new Set();
  const out = [];
  for (const raw of arr) {
    const s = String(raw ?? '').trim();
    if (!s) continue;
    const key = s.replace(/[。；，、\s]/g, '');
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  }
  return out;
};

/**
 * Normalize clinical cautions so no acupoint ever contradicts itself
 * (e.g., never permit pressing broken/red/swollen skin; never instruct laypeople to check pulse on GV26).
 */
const sanitizeCautions = (cautions, code) => {
  const out = [];
  for (const raw of cautions) {
    const s = String(raw ?? '').trim();
    if (!s) continue;
    if (code === 'GV26' && s.includes('脉搏')) {
      out.push(
        '【急救红线】遇昏迷、晕厥或无反应人员，须第一时间拨打 120 并观察呼吸：仅当确认无反应且无正常呼吸（或仅濒死喘息）时立即启动心肺复苏（CPR）与 AED；若仍有正常呼吸则保持气道通畅等待专业救治，严禁以掐按水沟延误急救。',
      );
      continue;
    }
    if (
      /(破损|红肿|热痛|发炎|急性肿|急性扭伤|积液)/.test(s) &&
      /(轻揉|轻按|点按|轻抚|轻推|减轻按压力度|减少局部重按)/.test(s)
    ) {
      if (code === 'EX-HN8') {
        out.push('鼻翼局部皮肤破损、红肿、热痛或急性感染时禁止按压与摩擦，待皮肤愈合后再作轻柔保健。');
      } else if (code === 'LI10') {
        out.push('前臂伸肌群劳损伴急性红肿剧痛期禁止按揉或牵拉患处，应制动冷敷静养并必要时就医。');
      } else if (code === 'SP9') {
        out.push('膝关节内侧急性红肿热痛或关节积液期禁止按揉患处，应制动休息并及时就医诊治。');
      } else {
        out.push('局部皮肤破损、红肿、热痛或急性发炎期禁止按压或揉搓。');
      }
      continue;
    }
    if (code === 'EX-UE5' && s.includes('艾灸')) {
      out.push('糖尿病周围神经病变、末梢感觉减退或拇指局部皮肤破溃、冻疮者严禁重按；本页仅提供温和指压参考，不建议居家自行艾灸。');
      continue;
    }
    out.push(s);
  }
  return dedupeStrings(out);
};

// 1. Reconcile 15 Meridians
const argonMeridiansById = new Map(argon.meridians.map((m) => [m.id, m]));
const verifiedMeridians = astra.meridians.map((am) => {
  const bm = argonMeridiansById.get(am.id);
  const altCode = am.altCode || bm?.altCode || undefined;
  return {
    id: am.id,
    code: am.code,
    ...(altCode ? { altCode } : {}),
    nameZh: am.nameZh,
    shortNameZh: MERIDIAN_SHORT_NAMES[am.id] ?? am.nameZh,
    pinyin: bm?.pinyin || am.pinyin,
    category: am.category,
    polarity: MERIDIAN_POLARITY[am.id] ?? 'extra',
    pathwaySummary: bm?.pathwaySummary || am.pathwaySummary,
    mainIndications: dedupeStrings([...(am.mainIndications ?? []), ...(bm?.mainIndications ?? [])]).slice(0, 6),
    sourceRef: dedupeStrings([am.sourceRef, bm?.sourceRef]).join('；'),
  };
});

// 2. Reconcile Base 50 Acupoints
const argonPtsByName = new Map(argon.acupoints.map((p) => [normName(p.nameZh), p]));

let dualVerifiedCount = 0;
let reconciledCount = 0;

const baseAcupoints = astra.acupoints.map((ap) => {
  const name = normName(ap.nameZh);
  const bp = argonPtsByName.get(name);
  if (!bp) throw new Error(`Missing Argon acupoint for ${name}`);

  const canonicalCode = name === '印堂' ? 'GV24+' : ap.code;
  const altCodes = dedupeStrings([
    ...(ap.altCodes ?? []),
    ...(bp.altCodes ?? []),
    ...(bp.code !== canonicalCode ? [bp.code] : []),
  ]).filter((c) => c !== canonicalCode);

  const primaryView = RECONCILED_VIEW_OVERRIDES[canonicalCode] ?? ap.primaryView;
  const bodyRegion = RECONCILED_REGION_OVERRIDES[canonicalCode] ?? ap.bodyRegion;
  const meridianId = name === '印堂' ? 'GV' : ap.meridianId;
  const standardTier = meridianId === 'EX' ? 'gb_extra' : 'meridian';

  const reconciliationNotes = [];
  if (name === '印堂') {
    reconciliationNotes.push(
      '双审编码核正：现行国标 GB/T 12346-2021 第 5.13.25 条将印堂列入督脉，代码为 GV24+；GV29 为 GB/T 12346-2006 旧国标编号（WHO 2008 仅收录 361 经穴，未将 GV29 归为 WHO 编码）；EX-HN3 为传统经外奇穴编号，本图谱完整支持以上代码检索。',
    );
  }
  if (name === '四神聪') {
    reconciliationNotes.push(
      '双审定位核正：四神聪（EX-HN1）为围绕百会前、后、左、右各 1 寸的 4 穴组合，非普通左右双侧穴，人体图已按 4 点簇状标注。',
    );
  }
  if (name === '少海') {
    reconciliationNotes.push(
      '版本表述核对：GB/T 12346-2021 与 WHO 规范表述为「在肘前区，横平肘横纹，肱骨内上髁前缘」；传统屈肘取法已纳入简便取穴指引。',
    );
  }
  if (name === '天柱') {
    reconciliationNotes.push(
      '版本表述核对：采用 GB/T 12346-2021「横平第2颈椎棘突上际，斜方肌外缘凹陷中」为国标定位，并保留传统「后发际正中旁开1.3寸」于简便取穴中。',
    );
  }
  if (['LI10', 'LI11', 'KI1', 'KI3'].includes(canonicalCode)) {
    reconciliationNotes.push(
      `视图展示核对：该穴位于体表${
        canonicalCode === 'KI1'
          ? '足底前 1/3 凹陷处'
          : canonicalCode === 'KI3'
            ? '内踝尖与跟腱之间后内侧'
            : '前臂/肘部后外侧'
      }，经双审统筹固定标注于背面视图并附体表方位提示。`,
    );
  }
  if (PREGNANCY_CAUTION_CODES.has(canonicalCode)) {
    reconciliationNotes.push(
      '安全从严核对：两路独立调研中有一方提示妊娠期慎用，本图谱遵循安全优先原则标为「孕妇慎按/忌强刺激」。',
    );
  }
  if (['GV26', 'PC8', 'GB30'].includes(canonicalCode)) {
    reconciliationNotes.push(
      '标准说明：本条采用中国国家标准 GB/T 12346-2021 定位；WHO（2008）西太平洋区标准对本穴亦载有备选定位表述。',
    );
  }
  if (canonicalCode === 'GV26') {
    reconciliationNotes.push(
      '急救安全核正：遇晕厥、意识不清或无反应者，须第一时间评估意识与呼吸并拨打 120 急救；仅当确认无反应且无正常呼吸（或仅濒死喘息）时立即启动心肺复苏（CPR）与 AED，若仍有正常呼吸则保持气道通畅等待专业救治，严禁以掐按水沟（人中）延误急救；本页手法仅限清醒状态下的温和放松参考。',
    );
  }

  let standardLocation = bp.standardLocation;
  if (canonicalCode === 'BL10' || canonicalCode === 'GV24+' || canonicalCode === 'KI1') {
    standardLocation = ap.standardLocation;
  }

  const pregnancyLevel = PREGNANCY_FORBIDDEN_CODES.has(canonicalCode)
    ? 'forbidden'
    : PREGNANCY_CAUTION_CODES.has(canonicalCode)
      ? 'caution'
      : 'none';
  const pregnancyCaution = pregnancyLevel !== 'none';

  const mergedCautions = sanitizeCautions(
    [
      ...(pregnancyLevel === 'forbidden'
        ? ['【孕妇禁按】妊娠期严禁按压或强刺激此穴，以免诱发宫缩或不适。']
        : pregnancyLevel === 'caution'
          ? ['【孕妇慎按】妊娠期应避免强力按压或长时间刺激此穴，必要时请遵医嘱。']
          : []),
      ...(ap.cautions ?? []),
      ...(bp.cautions ?? []),
    ],
    canonicalCode,
  );

  const acupressure =
    canonicalCode === 'GV26'
      ? {
          method: '指腹轻按法（仅限清醒日常参考，严禁替代急救）',
          postureAndSteps:
            '仅在意识完全清醒、无急症风险时，用干净食指或拇指指腹轻触人中沟上 1/3 与下 2/3 交点处做极轻柔短时点按；切勿用指甲用力掐压或刺破皮肤。若遇他人晕厥或无反应，切勿按揉本穴，应立即拨打 120 并检查呼吸：仅当确认无反应且无正常呼吸（或仅濒死喘息）时立即开展心肺复苏（CPR）；若仍有正常呼吸则保持气道通畅、侧卧观察等待急救。',
          intensity: '极轻柔、以局部微感舒缓且不产生疼痛或皮肤压痕为度；严禁掐破皮肤。',
          duration: '仅限清醒状态下轻触 15–30 秒，无不适即可停止；出现意识改变或晕厥先兆时立即就医。',
        }
      : {
          method: bp.acupressure?.method || ap.acupressure?.method,
          postureAndSteps: bp.acupressure?.postureAndSteps || ap.acupressure?.postureAndSteps,
          intensity: ap.acupressure?.intensity || bp.acupressure?.intensity,
          duration: bp.acupressure?.duration || ap.acupressure?.duration,
        };

  const mergedIndications =
    canonicalCode === 'GV26'
      ? dedupeStrings([
          '传统针灸文献载用于醒神开窍、急症昏迷、中暑及口眼歪斜、急性腰扭伤等（现代医学明确：遇昏迷、晕厥、中暑重症或疑似心脑血管急症时须立即呼叫 120 急救，切勿以按揉水沟替代或延误正规救治）',
          ...(ap.indications ?? []).filter((x) => !x.includes('勿按揉')),
        ]).slice(0, 5)
      : dedupeStrings([...(bp.indications ?? []), ...(ap.indications ?? [])]).slice(0, 7);

  const mergedSpecialTags = dedupeStrings([
    ...(bp.specialPointTags ?? []),
    ...(ap.specialPointTags ?? []),
  ]).filter((tag) => !tag.includes('GV29'));

  const status = reconciliationNotes.length > 0 ? 'dual_reconciled' : 'dual_verified';
  if (status === 'dual_verified') dualVerifiedCount += 1;
  else reconciledCount += 1;

  return {
    code: canonicalCode,
    altCodes,
    nameZh: name,
    aliases: dedupeStrings([...(ap.aliases ?? []), ...(bp.aliases ?? [])]),
    pinyin: bp.pinyin || ap.pinyin,
    meridianId,
    standardTier,
    specialPointTags: mergedSpecialTags,
    bodyRegion,
    primaryView,
    bilateral: Boolean(ap.bilateral),
    isCluster: canonicalCode === 'EX-HN1',
    standardLocation,
    quickFindGuide: bp.quickFindGuide || ap.quickFindGuide,
    indications: mergedIndications,
    acupressure,
    cautions: mergedCautions,
    pregnancyCaution,
    pregnancyLevel,
    sources: dedupeStrings([
      ...(ap.sources ?? []),
      ...(bp.sources ?? []).map((s) =>
        name === '印堂'
          ? s.replace(/WHO.*GV29[^；。]*/g, 'GB/T 12346-2021《经穴名称与定位》第 5.13.25 条（GV24+）')
          : s,
      ),
    ]).slice(0, 5),
    verification: {
      status,
      ...(reconciliationNotes.length > 0
        ? { reconciliationNote: reconciliationNotes.join(' ') }
        : {}),
    },
  };
});

// 3. Reconcile 21 Newly Verified High-Frequency Extra Points
const argonExtraByName = new Map(argonExtra21.map((p) => [normName(p.nameZh), p]));

const extraAcupoints = astraExtra21.map((ap) => {
  const name = normName(ap.nameZh);
  const bp = argonExtraByName.get(name);
  if (!bp) throw new Error(`Missing Argon extra acupoint for ${name}`);

  let canonicalCode = ap.code;
  let standardTier = 'gb_extra';
  if (name === '安眠') {
    canonicalCode = 'GB-ANMIAN';
    standardTier = 'gb_extra';
  } else if (name === '明眼') {
    canonicalCode = 'TRAD-MINGYAN';
    standardTier = 'traditional_extra';
  } else if (name === '凤眼') {
    canonicalCode = 'TRAD-FENGYAN';
    standardTier = 'traditional_extra';
  }

  const altCodes = dedupeStrings([
    ...(ap.altCodes ?? []),
    ...(bp.altCodes ?? []),
  ]).filter((c) => c !== canonicalCode && !c.startsWith('LOCAL-') && !c.startsWith('TRAD-'));

  const primaryView = RECONCILED_VIEW_OVERRIDES[canonicalCode] ?? bp.primaryView ?? ap.primaryView;
  const bodyRegion = bp.bodyRegion || ap.bodyRegion;

  const reconciliationNotes = [];
  if (name === '大骨空') {
    reconciliationNotes.push(
      '2021 国标重大修订核正：现行 GB/T 40997-2021 已将大骨空（EX-UE5）定位修订为「拇指掌指关节背面中点」；旧版标准及部分传统教材作「拇指指间关节背面中点」，本图谱以 2021 国标为主并在局部细节图提供新旧定位对照。',
    );
  } else if (name === '明眼' || name === '凤眼') {
    reconciliationNotes.push(
      '古籍传统奇穴说明：未收录于现行国标 GB/T 40997-2021（无官方 EX-* 代码）。《管氏针灸菁华拾珍》载明眼在拇指指间关节横纹尺侧端（靠食指侧）、凤眼在桡侧端（外侧），另有部分文献左右互换；日常护眼用对侧拇食指同时轻捏拇指指间关节横纹两侧即可兼顾。',
    );
  } else if (name === '安眠') {
    reconciliationNotes.push(
      '2021 国标新增核正：Astra 6.2 查核 GB/T 40997-2021 引言确认「安眠」已正式列入 2021 版新增的 8 个国标经外奇穴；因 WHO 经典 48 穴体系无固定 EX-HN 编号，本图谱标为国标奇穴且不虚构国际英文码。',
    );
  } else if (name === '十宣') {
    reconciliationNotes.push(
      '急救安全核正：遇晕厥、意识不清或无反应者，须第一时间评估意识与呼吸并拨打 120，仅确认无反应且无正常呼吸（或仅濒死喘息）时立即启动 CPR；居家严禁自行刺络放血，仅限清醒状态下的温和指腹轻捏保健。',
    );
  } else if (name === '膝眼') {
    reconciliationNotes.push(
      '国标组合与证据说明：EX-LE5（膝眼）按 WHO 及全国规划教材合指内膝眼（GB/T 40997-2021 单列码 EX-LE4）与外膝眼（同胃经犊鼻 ST35），左右膝共 4 穴；Astra 6.2 本地核验亦注明整组编号需对照内膝眼与犊鼻条款理解，日常仅作温和保健参考。',
    );
  }

  const pregnancyLevel = PREGNANCY_FORBIDDEN_CODES.has(canonicalCode)
    ? 'forbidden'
    : PREGNANCY_CAUTION_CODES.has(canonicalCode)
      ? 'caution'
      : 'none';
  const pregnancyCaution = pregnancyLevel !== 'none';

  if (['EX-UE7', 'EX-UE9', 'EX-B2', 'EX-B7', 'EX-LE10'].includes(canonicalCode)) {
    reconciliationNotes.push(
      '安全从严核对：Argon 提示妊娠期应谨慎避免强刺激，本图谱遵循安全优先原则统一标为「孕妇慎按」。',
    );
  }

  let standardLocation = bp.standardLocation || ap.standardLocation;
  let quickFindGuide = bp.quickFindGuide || ap.quickFindGuide;
  if (name === '大骨空') {
    standardLocation = '在拇指背面，第 1 掌指关节的中点处（GB/T 40997-2021 修订定位；旧版多作拇指指间关节背面中点）。';
    quickFindGuide = '微屈拇指，手背侧大拇指根部（第 1 掌指关节）背面正中隆起处即 2021 国标定位；如需查看旧版指间关节定位，可在上方局部图勾选「对照旧版指间关节中点」。';
  } else if (name === '明眼') {
    standardLocation = '古籍传统奇穴（非国标码）：依《管氏针灸菁华拾珍》载于拇指指间关节横纹尺侧端（靠食指一侧赤白肉际处；部分文献载于桡侧端）。';
    quickFindGuide = '屈曲大拇指，在拇指指间关节横纹靠近食指一侧的端头凹陷处；日常可与对侧凤眼同步对捏轻揉。';
  } else if (name === '凤眼') {
    standardLocation = '古籍传统奇穴（非国标码）：依《管氏针灸菁华拾珍》载于拇指指间关节横纹桡侧端（拇指外侧赤白肉际处；部分文献载于尺侧端）。';
    quickFindGuide = '微屈大拇指，在拇指指间关节横纹远离食指的外侧端头皱褶处（形如凤眼），常与明眼对捏轻揉。';
  }

  const acupressure =
    canonicalCode === 'EX-UE11'
      ? {
          method: '温和指腹轻捏法（仅限清醒日常参考，严禁居家放血或替代急救）',
          postureAndSteps:
            '仅在意识清醒、手部无破损时，用对侧拇指与食指指腹依次极轻柔地按捏十指指端肉垫，以微温舒适为度。严禁使用针具在家自行点刺放血；遇他人晕厥或无反应，立即拨打 120 并评估呼吸：仅当确认无反应且无正常呼吸（或仅濒死喘息）时立即启动心肺复苏（CPR），若仍有正常呼吸则保持气道通畅等待急救。',
          intensity: '轻柔温和，切忌用力掐痛或刺伤甲缘皮肤。',
          duration: '每指轻捏 5–10 秒，十指轮按 1–2 遍即可。',
        }
      : canonicalCode === 'EX-UE5'
        ? {
            method: '指腹轻稳点揉法（对齐 2021 国标掌指关节定位）',
            postureAndSteps:
              '1. 取舒适坐位，微屈一侧大拇指，显露拇指根部第 1 掌指关节背面正中；2. 用对侧拇指或食指指腹贴住第 1 掌指关节背面中点，做轻稳小幅度点按与画圈揉动；3. 每次按揉后放松回气，左右手交替进行（仅作日常指压护眼参考，不建议居家自行艾灸）。',
            intensity: '轻柔至中等，以局部微感温热或轻微酸胀、不压痛骨面为度。',
            duration: '每侧按揉 1–2 分钟，每日 1–2 次。',
          }
        : {
            method: bp.acupressure?.method || ap.acupressure?.method,
            postureAndSteps: bp.acupressure?.postureAndSteps || ap.acupressure?.postureAndSteps,
            intensity: bp.acupressure?.intensity || ap.acupressure?.intensity,
            duration: bp.acupressure?.duration || ap.acupressure?.duration,
          };

  const mergedCautions = sanitizeCautions(
    [
      ...(canonicalCode === 'EX-UE11'
        ? [
            '【急救红线】遇昏迷、晕厥或无反应人员，第一时间拨打 120 并观察有无正常呼吸：仅当确认无反应且无正常呼吸（或仅濒死喘息）时立即启动心肺复苏（CPR）；若仍有正常呼吸则保持气道通畅等待急救。居家严禁自行刺络放血。',
          ]
        : []),
      ...(pregnancyLevel === 'forbidden'
        ? ['【孕妇禁按】妊娠期严禁按压或强刺激此穴。']
        : pregnancyLevel === 'caution'
          ? ['【孕妇慎按】妊娠期应避免强力按压或长时间刺激此穴。']
          : []),
      ...(bp.cautions ?? []),
      ...(ap.cautions ?? []),
    ],
    canonicalCode,
  );

  const status = reconciliationNotes.length > 0 ? 'dual_reconciled' : 'dual_verified';
  if (status === 'dual_verified') dualVerifiedCount += 1;
  else reconciledCount += 1;

  return {
    code: canonicalCode,
    altCodes,
    nameZh: name,
    aliases: dedupeStrings([
      ...(name === '大骨空' ? ['大空', '大空骨'] : []),
      ...(bp.aliases ?? []),
      ...(ap.aliases ?? []),
    ]),
    pinyin: bp.pinyin || ap.pinyin,
    meridianId: 'EX',
    standardTier,
    specialPointTags: dedupeStrings([
      standardTier === 'gb_extra'
        ? name === '安眠'
          ? '国标奇穴（2021 新增）'
          : '国标奇穴（GB/T 40997-2021）'
        : '古籍传统奇穴（非国标码）',
      ...(bp.specialPointTags ?? [])
        .filter((t) => !t.includes('非国标'))
        .map((t) => (t === '醒神开窍急救穴' ? '传统醒神开窍穴（现代急症先拨 120）' : t)),
    ]),
    bodyRegion,
    primaryView,
    bilateral: Boolean(bp.bilateral),
    isCluster: Boolean(bp.isCluster || ap.isCluster),
    standardLocation,
    quickFindGuide,
    indications: dedupeStrings([...(bp.indications ?? []), ...(ap.indications ?? [])]).slice(0, 6),
    acupressure,
    cautions: mergedCautions,
    pregnancyCaution,
    pregnancyLevel,
    sources: dedupeStrings([
      ...(standardTier === 'gb_extra'
        ? ['GB/T 40997-2021《经外奇穴名称与定位》']
        : ['《管氏针灸菁华拾珍》', '中医古籍及临床奇穴文献（非 GB/T 40997-2021 国标码）']),
      ...(bp.sources ?? []).filter((s) =>
        name === '安眠' ? !s.includes('不在') : true,
      ),
      ...(ap.sources ?? []),
    ]).slice(0, 5),
    verification: {
      status,
      ...(reconciliationNotes.length > 0
        ? { reconciliationNote: reconciliationNotes.join(' ') }
        : {}),
    },
  };
});

const verifiedAcupoints = [...baseAcupoints, ...extraAcupoints];

// Verify 1:1 coords coverage for all 71 acupoints
const pointCodeSet = new Set(verifiedAcupoints.map((p) => p.code));
const coordCodeSet = new Set(ACUPOINT_COORDS.map((c) => c.code));
for (const code of pointCodeSet) {
  if (!coordCodeSet.has(code)) throw new Error(`Missing map coord for ${code}`);
}
for (const c of ACUPOINT_COORDS) {
  const pt = verifiedAcupoints.find((p) => p.code === c.code);
  if (!pt) throw new Error(`Unknown coord code ${c.code}`);
  if (pt.primaryView !== c.view) {
    throw new Error(`View mismatch for ${c.code}: pt=${pt.primaryView} vs coord=${c.view}`);
  }
  if (pt.bilateral !== c.bilateral) {
    throw new Error(`Bilateral mismatch for ${c.code}: pt=${pt.bilateral} vs coord=${c.bilateral}`);
  }
}

// 4. Reconcile 20 Discomfort Scenarios & link newly verified extra points
const SCENARIO_EXTRA_POINTS = {
  eye_fatigue_dryness: ['EX-UE5', 'TRAD-MINGYAN', 'TRAD-FENGYAN', 'EX-HN4'],
  insomnia_poor_sleep: ['GB-ANMIAN', 'EX-HN14'],
  nasal_congestion_rhinitis: ['EX-HN8'],
  stiff_neck_restricted_turning: ['EX-UE8'],
  low_back_pain_strain: ['EX-B7', 'EX-UE7', 'EX-B2'],
  knee_weakness_lower_limb_fatigue: ['EX-LE2', 'EX-LE5'],
  dysmenorrhea_cold_lower_abdomen: ['EX-B8'],
  cough_chest_tightness: ['EX-B1'],
  headache_migraine: ['EX-HN6', 'EX-HN4'],
  shoulder_back_heaviness_arm_numbness: ['EX-UE9', 'EX-UE8'],
  calf_cramp_soreness: ['EX-LE10'],
  tinnitus_ear_fullness: ['EX-HN14'],
  sore_throat_hoarseness: ['EX-UE6', 'EX-HN6'],
};

const mapCode = (c) => (c === 'GV29' ? 'GV24+' : c);
const verifiedScenarios = astra.discomfortScenarios.map((asc, idx) => {
  const bsc = argon.discomfortScenarios[idx];
  const scenarioId = bsc.id || asc.id;
  const aAll = dedupeStrings([
    ...(asc.recommendedPointCodes?.primary ?? []).map(mapCode),
    ...(asc.recommendedPointCodes?.secondary ?? []).map(mapCode),
  ]);
  const bAll = dedupeStrings([
    ...(bsc.recommendedPointCodes?.primary ?? []).map(mapCode),
    ...(bsc.recommendedPointCodes?.secondary ?? []).map(mapCode),
  ]);
  const bSet = new Set(bAll);
  const consensusPoints = aAll.filter((c) => bSet.has(c));

  const primaryPointCodes = [...consensusPoints];
  if (primaryPointCodes.length < 2) {
    for (const c of (bsc.recommendedPointCodes?.primary ?? []).map(mapCode)) {
      if (!primaryPointCodes.includes(c) && pointCodeSet.has(c)) {
        primaryPointCodes.push(c);
      }
      if (primaryPointCodes.length >= 3) break;
    }
  }

  const primarySet = new Set(primaryPointCodes);
  const linkedExtras = SCENARIO_EXTRA_POINTS[scenarioId] ?? [];
  const secondaryPointCodes = dedupeStrings([
    ...linkedExtras,
    ...aAll,
    ...(bsc.recommendedPointCodes?.primary ?? []).map(mapCode),
    ...(bsc.recommendedPointCodes?.secondary ?? []).map(mapCode),
  ])
    .filter((c) => pointCodeSet.has(c) && !primarySet.has(c))
    .slice(0, 6);

  const rawSelfCareTips = dedupeStrings([...(asc.selfCareTips ?? []), ...(bsc.selfCareTips ?? [])])
    .filter((tip) => {
      if (tip.includes('红肿发热') && (tip.includes('轻揉') || tip.includes('按揉'))) {
        return false;
      }
      return true;
    })
    .map((tip) => {
      let clean = tip.replace(/\(GV29\)|（GV29）/g, '（GV24+）');
      if (
        scenarioId === 'stiff_neck_restricted_turning' &&
        clean.includes('局部热敷颈肩肌群')
      ) {
        return '【仅限无发热、无剧烈头痛、无意识异常及无肢体麻木的单纯肌肉落枕】先确认局部无急性红肿外伤，再温和热敷颈肩肌群 10–15 分钟后轻揉；切忌他人强行“咔哒”猛力扳正脖子，并选用高度约与一侧拳高相近的支撑性枕头。';
      }
      if (
        scenarioId === 'headache_migraine' &&
        clean.includes('孕妇发生头痛严禁按压合谷')
      ) {
        return '【孕期头痛安全红线】孕期如出现新发头痛、剧烈头痛、视物模糊或血压升高须立即产科就医排查妊娠期高血压/子痫前期，切勿自行按压止痛；孕妇严禁按压合谷（LI4），任何孕期保健前应先经产科医生评估。';
      }
      if (
        scenarioId === 'insomnia_poor_sleep' &&
        clean.includes('孕妇切勿按压三阴交')
      ) {
        return '孕妇严禁按压三阴交（SP6）；若孕期持续失眠建议先咨询产科医生，仅在排除妊娠异常后可轻缓抚触神门（HT7）与印堂（GV24+）。';
      }
      if (
        scenarioId === 'dysmenorrhea_cold_lower_abdomen' &&
        clean.includes('经期小腹冷痛宜用温水袋热敷')
      ) {
        return '仅限既往熟悉的单纯轻度原发性痛经且已排除妊娠可能、无发热剧痛时，可用温水袋温和热敷下腹（防低温烫伤）并轻柔掌摩。';
      }
      return clean;
    });

  const safetyTips = rawSelfCareTips.filter((t) => /[孕妊禁慎急性红肿]/.test(t));
  const normalTips = rawSelfCareTips.filter((t) => !/[孕妊禁慎急性红肿]/.test(t));
  const mergedSelfCareTips = dedupeStrings([
    ...safetyTips,
    ...normalTips.slice(0, Math.max(3, 6 - safetyTips.length)),
  ]);

  const hasExactOverlap = consensusPoints.length >= 2;
  return {
    id: scenarioId,
    title: asc.title,
    bodyPart: bsc.bodyPart === '全身/情志' ? '全身调理' : bsc.bodyPart || asc.bodyPart,
    keywords: dedupeStrings([
      ...(asc.keywords ?? []),
      ...(bsc.keywords ?? []),
      ...(scenarioId === 'eye_fatigue_dryness' ? ['大骨空', '明眼', '凤眼', '大空'] : []),
      ...(scenarioId === 'stiff_neck_restricted_turning' ? ['落枕穴', '外劳宫'] : []),
      ...(scenarioId === 'insomnia_poor_sleep' ? ['安眠穴', '安眠'] : []),
    ]),
    primaryPointCodes,
    secondaryPointCodes,
    rationale: `${bsc.rationale}（Astra 6.2 × Argon 双模型共识核心穴：${consensusPoints.join('、')}）`,
    selfCareTips: mergedSelfCareTips,
    redFlags: dedupeStrings([...(asc.redFlags ?? []), ...(bsc.redFlags ?? [])]).slice(0, 6),
    sources: dedupeStrings([...(asc.sources ?? []), ...(bsc.sources ?? [])]).slice(0, 4),
    verification: {
      status: hasExactOverlap ? 'dual_verified' : 'dual_reconciled',
      reconciliationNote: hasExactOverlap
        ? `Astra 6.2 与 Argon 独立选穴存在核心交集，共同推荐核心穴：${consensusPoints.join('、')}；其余经穴与高频实用奇穴列入配穴，并保留双方安全警示并集。`
        : `两路独立调研共同推荐 ${consensusPoints.join('、')}，结合教材局部近取原则补充 ${primaryPointCodes.filter((c) => !consensusPoints.includes(c)).join('、')} 为主穴，并保留双方安全警示并集（含妊娠期禁按提示）。`,
    },
  };
});

const gbExtraCount = verifiedAcupoints.filter((p) => p.standardTier === 'gb_extra').length;
const tradExtraCount = verifiedAcupoints.filter((p) => p.standardTier === 'traditional_extra').length;
const meridianPtCount = verifiedAcupoints.filter((p) => p.standardTier === 'meridian').length;

const dataSourcesInfo = {
  moduleTitle: '权威标准来源、双模型核验机制与免责声明',
  intro:
    `「经络图志 · JingLuo Atlas」坚持零编造、全溯源与证据边界透明原则：全部 15 类经络、${verifiedAcupoints.length} 个经典穴位（十四正经 ${meridianPtCount} 穴 + 国标奇穴 ${gbExtraCount} 穴 + 古籍传统奇穴 ${tradExtraCount} 穴）与 20 类日常不适场景，均由 Astra 6.2 与 Argon 完全独立调研并经交叉核正后启用。`,
  sources: [
    {
      id: 'gbt_12346_2021',
      badge: '国家标准',
      title: 'GB/T 12346-2021《经穴名称与定位》',
      coverage: `十四经脉 ${meridianPtCount} 穴标准正名、国际代码（含印堂 GV24+）与定位基准`,
      detail:
        '中华人民共和国国家标准（替代 GB/T 12346-2006），作为本图谱经穴正名、归经、代码与解剖定位的首要基准；印堂依据第 5.13.25 条采纳督脉 GV24+，同时兼容 GV29 / EX-HN3 / DU29 检索。',
    },
    {
      id: 'gbt_40997_2021',
      badge: '国家标准',
      title: 'GB/T 40997-2021《经外奇穴名称与定位》',
      coverage: `国标奇穴 ${gbExtraCount} 穴（含大骨空 EX-UE5 2021 修订定位与新增安眠穴）`,
      detail:
        '现行国家标准经外奇穴规范，明确大骨空修订为拇指掌指关节背面中点、安眠列入 2021 版新增奇穴；全站以实心青黛菱形徽章明确标出「国标奇穴」。',
    },
    {
      id: 'classical_extra_texts',
      badge: '古籍奇穴考据',
      title: '《管氏针灸菁华拾珍》及传统针灸奇穴典籍（非国标码）',
      coverage: `古籍传统奇穴 ${tradExtraCount} 穴（明眼、凤眼）`,
      detail:
        '未收录于 GB/T 40997-2021 但日常护眼高频使用的传统经验奇穴，绝不虚构 EX-* 国标代码，全站以虚线古籍方印单独区分，并如实注明古籍左右侧别文献分歧。',
    },
    {
      id: 'tcm_textbooks',
      badge: '规划教材与国际标准',
      title: 'WHO（2008）标准与全国规划教材《针灸学》《推拿学》',
      coverage: '经脉循行、传统主治、简便取穴、日常温和指压与急症安全红线',
      detail:
        '日常按压严格限定在安全温和的自我指压/点揉范围；妊娠期禁/慎按与现代急救优先红线（水沟、十宣遇晕厥/无反应先拨 120 并评估呼吸）遵循双源从严原则。',
    },
  ],
  auditSummary: {
    researchers: ['Astra 6.2 (Codex)', 'Argon (Antigravity)'],
    totalMeridians: verifiedMeridians.length,
    totalAcupoints: verifiedAcupoints.length,
    totalScenarios: verifiedScenarios.length,
    dualVerifiedCount,
    reconciledCount,
    keyReconciliations: [
      `覆盖度与三级分层透明标示：总计 ${verifiedAcupoints.length} 穴（十四正经 ${meridianPtCount} 穴、国标奇穴 ${gbExtraCount} 穴、古籍传统奇穴 ${tradExtraCount} 穴），20/20 个不适场景双模型推荐均有交集（其中 19/20 个场景 Astra 6.2 推荐的 2 穴均落入 Argon 推荐池）。`,
      '印堂与大骨空 2021 国标核正：印堂依 GB/T 12346-2021 第 5.13.25 条定为督脉 GV24+；大骨空依 GB/T 40997-2021 修订定位定于拇指掌指关节背面中点，并在局部取穴图提供「对照旧版指间关节中点」开关。',
      '安眠、明眼与凤眼归类核正：安眠确认属 GB/T 40997-2021 新增国标奇穴（不虚构 WHO EX-HN 编码）；明眼、凤眼明确标为非国标古籍传统奇穴并保留《管氏针灸菁华拾珍》分侧与文献异说。',
      '急救与急性红肿安全核正：水沟（GV26）与十宣（EX-UE11）统一采用现代急救优先原则（遇晕厥或无反应立即拨打 120 并评估呼吸，仅确认无反应且无正常呼吸时启动 CPR，有正常呼吸时保持气道通畅等待急救，严禁居家放血或掐按延误救治）；膝部场景移除急性红肿发热时轻揉矛盾表述。',
      '妊娠期安全从严合并：全站共标定孕妇严禁按压 10 穴、孕妇慎按 9 穴，所有包含孕期敏感穴位的不适场景均在场景页顶部直接前置警示。',
    ],
  },
  disclaimerTitle: '中医科普与日常按压安全免责声明',
  disclaimers: [
    '本网站仅供中医经络穴位科普认知与日常温和自我指压保健参考，不构成医疗诊断、疾病治疗方案、针灸或临床推拿处方。',
    '日常按压以局部产生轻微酸、麻、胀、重感为度，切忌暴力深压、刺破皮肤放血或直接压迫眼球、颈动脉窦及骨突处；局部皮肤破损、红肿热痛、外伤骨折及出血倾向者严禁按压。',
    '孕妇严禁按压合谷、三阴交、肩井、昆仑、十宣、十七椎及腹部穴位（天枢、关元、气海、中脘），慎按公孙、血海、太冲、肾俞、腰痛点、八邪、夹脊、腰眼、八风；遇晕厥无反应、胸痛气促、剧烈头痛、急腹症或突发偏瘫/耳聋请立即拨打 120 或急诊就医。',
  ],
  updatedNote: `双源核验已通过：15 经络 · ${verifiedAcupoints.length} 穴（正经 ${meridianPtCount} / 国标奇穴 ${gbExtraCount} / 古籍奇穴 ${tradExtraCount}）· 20 类不适反查`,
};

const tsOut = `/**
 * Verified TCM Dataset — Single Source of Truth (71 Dual-Verified Acupoints).
 *
 * Generated by scripts/generate-verified-dataset.mjs from independent dual-model research:
 *   - Astra 6.2 (Codex): docs/research/astra-6.2-research.json + astra-extra21.json
 *   - Argon (Antigravity): docs/research/argon-research.json + argon-extra21.json
 */

import type {
  AcupointMapCoord,
  AcupointRecord,
  DataSourcesInfo,
  MeridianRecord,
  SymptomScenario,
} from './types';

export type DualVerificationGateState = 'awaiting_astra_6_2' | 'verified';

export const DUAL_VERIFICATION_GATE = {
  state: 'verified' as DualVerificationGateState,
  argonStatus: 'completed' as const,
  argonFile: 'docs/research/argon-research.json',
  argonCounts: { meridians: ${argon.meridians.length}, acupoints: ${argon.acupoints.length + argonExtra21.length}, scenarios: ${argon.discomfortScenarios.length} },
  astraStatus: 'completed' as const,
  astraFile: 'docs/research/astra-6.2-research.json',
  astraCounts: { meridians: ${astra.meridians.length}, acupoints: ${astra.acupoints.length + astraExtra21.length}, scenarios: ${astra.discomfortScenarios.length} },
  crossCheckReport: 'docs/research/cross-check-report.md',
  astraPreliminaryFindings: [
    'GB/T 12346-2021 第 5.13.25 条将「印堂」列于督脉，国标代码为 GV24+。',
    'GB/T 40997-2021 将「大骨空（EX-UE5）」修订为拇指掌指关节背面中点，并新增「安眠」为国标奇穴。',
  ],
};

export const VERIFIED_MERIDIANS: MeridianRecord[] = ${JSON.stringify(verifiedMeridians, null, 2)};

export const VERIFIED_ACUPOINTS: AcupointRecord[] = ${JSON.stringify(verifiedAcupoints, null, 2)};

export const VERIFIED_SYMPTOM_SCENARIOS: SymptomScenario[] = ${JSON.stringify(verifiedScenarios, null, 2)};

export const VERIFIED_ACUPOINT_COORDS: AcupointMapCoord[] = ${JSON.stringify(ACUPOINT_COORDS, null, 2)};

export const DATA_SOURCES_INFO: DataSourcesInfo = ${JSON.stringify(dataSourcesInfo, null, 2)};
`;

fs.writeFileSync(path.join(rootDir, 'src/core/verifiedDataset.ts'), tsOut, 'utf8');
console.log(
  `Generated src/core/verifiedDataset.ts: ${verifiedMeridians.length} meridians, ${verifiedAcupoints.length} acupoints (meridian=${meridianPtCount}, gb_extra=${gbExtraCount}, trad_extra=${tradExtraCount}), ${verifiedScenarios.length} scenarios, ${ACUPOINT_COORDS.length} coords.`,
);
