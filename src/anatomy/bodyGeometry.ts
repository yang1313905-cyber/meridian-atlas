/**
 * Canonical 2D Human Body Silhouette & Anatomical Reference Landmarks
 * Coordinate space: 0..360 x 0..720, symmetric centerline x = 180.
 */

import type { BodyView } from '../core/types';

export const BODY_VIEWBOX = {
  width: 360,
  height: 720,
  centerX: 180,
} as const;

const SILHOUETTE_LEFT_SEGMENTS =
  'M 180 24 ' +
  'C 162 24 152 38 152 58 ' +
  'C 152 74 158 88 164 95 ' +
  'L 164 112 ' +
  'C 150 118 134 126 116 130 ' +
  'C 96 134 88 150 86 174 ' +
  'C 84 202 82 232 76 262 ' +
  'C 68 292 60 328 54 366 ' +
  'C 47 377 41 393 42 409 ' +
  'C 43 417 48 421 53 419 ' +
  'C 57 417 61 407 65 403 ' +
  'C 67 411 70 416 74 414 ' +
  'C 78 411 78 395 77 382 ' +
  'C 82 368 87 350 93 328 ' +
  'C 101 301 108 281 114 264 ' +
  'C 120 246 124 222 126 206 ' +
  'C 128 232 130 264 126 296 ' +
  'C 122 318 114 342 112 374 ' +
  'C 110 414 114 460 124 506 ' +
  'C 126 520 128 534 126 548 ' +
  'C 120 574 122 604 132 638 ' +
  'C 136 654 138 666 136 676 ' +
  'C 128 686 122 694 126 700 ' +
  'C 134 704 156 704 164 696 ' +
  'C 168 688 164 674 162 662 ' +
  'C 164 636 168 606 168 574 ' +
  'C 168 548 166 528 168 508 ' +
  'C 172 472 175 430 177 386 ' +
  'L 180 382';

function buildClosedSymmetricSilhouette(leftD: string, axisX = 180): string {
  const tokens = leftD.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  interface Seg {
    type: 'L' | 'C';
    from: [number, number];
    pts: number[];
  }
  const segs: Seg[] = [];
  let i = 0;
  let cur: [number, number] = [0, 0];
  let cmd = '';

  while (i < tokens.length) {
    const t = tokens[i];
    if (/^[A-Za-z]$/.test(t)) {
      cmd = t;
      i += 1;
      continue;
    }
    if (cmd === 'M') {
      cur = [Number(tokens[i]), Number(tokens[i + 1])];
      i += 2;
    } else if (cmd === 'L') {
      const to: [number, number] = [Number(tokens[i]), Number(tokens[i + 1])];
      segs.push({ type: 'L', from: cur, pts: [to[0], to[1]] });
      cur = to;
      i += 2;
    } else if (cmd === 'C') {
      const p = [
        Number(tokens[i]),
        Number(tokens[i + 1]),
        Number(tokens[i + 2]),
        Number(tokens[i + 3]),
        Number(tokens[i + 4]),
        Number(tokens[i + 5]),
      ];
      segs.push({ type: 'C', from: cur, pts: p });
      cur = [p[4], p[5]];
      i += 6;
    } else {
      i += 1;
    }
  }

  const mx = (x: number) => Math.round((2 * axisX - x) * 10) / 10;
  const rightParts: string[] = [];
  for (let k = segs.length - 1; k >= 0; k -= 1) {
    const s = segs[k];
    if (s.type === 'L') {
      rightParts.push(`L ${mx(s.from[0])} ${s.from[1]}`);
    } else {
      rightParts.push(
        `C ${mx(s.pts[2])} ${s.pts[3]} ${mx(s.pts[0])} ${s.pts[1]} ${mx(s.from[0])} ${s.from[1]}`,
      );
    }
  }
  return `${leftD} ${rightParts.join(' ')} Z`;
}

export const BODY_SILHOUETTE_PATH = buildClosedSymmetricSilhouette(
  SILHOUETTE_LEFT_SEGMENTS,
  BODY_VIEWBOX.centerX,
);

/** Subtle anatomical surface landmarks for TCM bone-measure (骨度分寸) orientation */
export const BODY_LANDMARKS: Record<BodyView, string[]> = {
  front: [
    // Subtle face orientation (brow line, nose bridge, mouth)
    'M 164 52 Q 172 49 177 52 M 183 52 Q 188 49 196 52',
    'M 180 54 L 180 68',
    'M 173 78 Q 180 81 187 78',
    // Clavicles
    'M 176 132 Q 150 129 124 136',
    'M 184 132 Q 210 129 236 136',
    // Sternum & costal arch hints
    'M 180 138 L 180 236',
    'M 134 222 Q 158 238 180 232 Q 202 238 226 222',
    // Umbilicus (神阙参考标志)
    'M 177 308 A 3 3 0 1 0 183 308 A 3 3 0 1 0 177 308',
    // Elbow creases
    'M 80 264 Q 95 268 109 264',
    'M 280 264 Q 265 268 251 264',
    // Wrist creases
    'M 56 364 Q 67 368 78 366',
    'M 304 364 Q 293 368 282 366',
    // Kneecaps (patella)
    'M 138 522 Q 147 514 156 522 Q 147 536 138 522 Z',
    'M 222 522 Q 213 514 204 522 Q 213 536 222 522 Z',
    // Ankle malleoli hints
    'M 136 664 Q 148 669 162 664',
    'M 224 664 Q 212 669 198 664',
  ],
  back: [
    // Occipital hairline curve
    'M 161 92 Q 180 99 199 92',
    // Spine midline (督脉体表脊柱标志)
    'M 180 104 L 180 356',
    // Scapular spine & medial borders
    'M 126 164 Q 144 156 158 164 L 154 224 Q 140 218 128 196',
    'M 234 164 Q 216 156 202 164 L 206 224 Q 220 218 232 196',
    // Iliac crest / waist reference
    'M 126 308 Q 152 316 180 314 Q 208 316 234 308',
    // Gluteal fold hints
    'M 122 410 Q 150 418 176 402',
    'M 238 410 Q 210 418 184 402',
    // Popliteal knee creases (委中体表标志)
    'M 129 522 Q 146 526 163 522',
    'M 231 522 Q 214 526 197 522',
    // Achilles tendons
    'M 146 616 L 146 668',
    'M 214 616 L 214 668',
  ],
};

export function mirrorX(x: number): number {
  return Math.round((2 * BODY_VIEWBOX.centerX - x) * 10) / 10;
}
