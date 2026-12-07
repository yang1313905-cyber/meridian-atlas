#!/usr/bin/env node
/**
 * Dual-Model Independent Research Cross-Verification Tool
 * Compares:
 *   1. docs/research/astra-6.2-research.json (Astra 6.2)
 *   2. docs/research/argon-research.json     (Argon)
 *
 * Outputs a structured comparison report to docs/research/cross-check-report.md
 * once both files are present. If either file is missing, exits gracefully with
 * a clear readiness summary so we never silently publish single-model data.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const researchDir = path.join(rootDir, 'docs', 'research');

const ASTRA_PATH = path.join(researchDir, 'astra-6.2-research.json');
const ARGON_PATH = path.join(researchDir, 'argon-research.json');
const REPORT_MD_PATH = path.join(researchDir, 'cross-check-report.md');

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function getCollection(doc, candidates) {
  for (const key of candidates) {
    if (Array.isArray(doc?.[key])) return doc[key];
  }
  return [];
}

function summarizeDoc(name, filePath, doc) {
  if (!doc) {
    return `${name}: MISSING (${path.relative(rootDir, filePath)})`;
  }
  const meridians = getCollection(doc, ['meridians']);
  const acupoints = getCollection(doc, ['acupoints']);
  const scenarios = getCollection(doc, ['discomfortScenarios', 'symptomScenarios', 'scenarios']);
  return `${name}: READY (${meridians.length} meridians, ${acupoints.length} acupoints, ${scenarios.length} scenarios)`;
}

function normalizeName(s) {
  return String(s ?? '')
    .trim()
    .replace(/（.*?）|\(.*?\)/g, '')
    .replace(/\s+/g, '');
}

function indexByName(list) {
  const map = new Map();
  for (const item of list) {
    map.set(normalizeName(item.nameZh ?? item.title ?? item.code), item);
  }
  return map;
}

const astra = readJsonIfExists(ASTRA_PATH);
const argon = readJsonIfExists(ARGON_PATH);

console.log('=== Dual-Model TCM Research Gate Check ===');
console.log('  ' + summarizeDoc('Astra 6.2', ASTRA_PATH, astra));
console.log('  ' + summarizeDoc('Argon    ', ARGON_PATH, argon));

if (!astra || !argon) {
  console.log(
    '\nGate status: LOCKED — Both independent research files are required before generating cross-check-report.md or populating verifiedDataset.ts.',
  );
  process.exit(0);
}

const astraPoints = indexByName(getCollection(astra, ['acupoints']));
const argonPoints = indexByName(getCollection(argon, ['acupoints']));
const allPointNames = Array.from(new Set([...astraPoints.keys(), ...argonPoints.keys()]));

const codeDiffs = [];
const viewOrBilateralDiffs = [];
const pregnancyDiffs = [];
const missingInEither = [];

const hasPregnancyKeyword = (pt) =>
  JSON.stringify(pt?.cautions ?? []).includes('孕') ||
  JSON.stringify(pt?.cautions ?? []).includes('妊娠');

for (const name of allPointNames) {
  const a = astraPoints.get(name);
  const b = argonPoints.get(name);
  if (!a || !b) {
    missingInEither.push({ name, inAstra: Boolean(a), inArgon: Boolean(b) });
    continue;
  }
  if (String(a.code).toUpperCase() !== String(b.code).toUpperCase()) {
    codeDiffs.push({
      name,
      astraCode: a.code,
      astraAlt: a.altCodes ?? [],
      argonCode: b.code,
      argonAlt: b.altCodes ?? [],
    });
  }
  if (a.primaryView !== b.primaryView || Boolean(a.bilateral) !== Boolean(b.bilateral)) {
    viewOrBilateralDiffs.push({
      name,
      astra: { primaryView: a.primaryView, bilateral: a.bilateral },
      argon: { primaryView: b.primaryView, bilateral: b.bilateral },
    });
  }
  if (hasPregnancyKeyword(a) !== hasPregnancyKeyword(b)) {
    pregnancyDiffs.push({
      name,
      astraMentionsPregnancy: hasPregnancyKeyword(a),
      argonMentionsPregnancy: hasPregnancyKeyword(b),
    });
  }
}

const lines = [
  '# Astra 6.2 × Argon 独立调研交叉比对报告',
  '',
  `- 生成时间：${new Date().toISOString()}`,
  `- ${summarizeDoc('Astra 6.2', ASTRA_PATH, astra)}`,
  `- ${summarizeDoc('Argon', ARGON_PATH, argon)}`,
  `- 合并穴位总数：${allPointNames.length}`,
  '',
  `## 1. 穴位覆盖缺失（${missingInEither.length} 项）`,
  ...(missingInEither.length
    ? missingInEither.map(
        (d) => `- **${d.name}**: Astra=${d.inAstra ? '有' : '缺'}, Argon=${d.inArgon ? '有' : '缺'}`,
      )
    : ['- 无缺失，两侧完整对齐。']),
  '',
  `## 2. 国际/国标主代码差异（${codeDiffs.length} 项）`,
  ...(codeDiffs.length
    ? codeDiffs.map(
        (d) =>
          `- **${d.name}**: Astra=\`${d.astraCode}\` (alt: ${d.astraAlt.join(', ') || '无'}) vs Argon=\`${d.argonCode}\` (alt: ${d.argonAlt.join(', ') || '无'})`,
      )
    : ['- 全部一致。']),
  '',
  `## 3. 体表视角 / 双侧对称性差异（${viewOrBilateralDiffs.length} 项）`,
  ...(viewOrBilateralDiffs.length
    ? viewOrBilateralDiffs.map(
        (d) =>
          `- **${d.name}**: Astra=${JSON.stringify(d.astra)} vs Argon=${JSON.stringify(d.argon)}`,
      )
    : ['- 全部一致。']),
  '',
  `## 4. 孕妇禁忌标注差异（${pregnancyDiffs.length} 项）`,
  ...(pregnancyDiffs.length
    ? pregnancyDiffs.map(
        (d) =>
          `- **${d.name}**: Astra=${d.astraMentionsPregnancy ? '有提示' : '未提'} vs Argon=${d.argonMentionsPregnancy ? '有提示' : '未提'}`,
      )
    : ['- 全部一致。']),
  '',
];

fs.writeFileSync(REPORT_MD_PATH, lines.join('\n'), 'utf8');
console.log(`\nCross-check report written to ${path.relative(rootDir, REPORT_MD_PATH)}`);
