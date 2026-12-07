/**
 * Song-Dynasty Gongbi Local Close-up Acupoint Diagrams with Precision Interactive SVG Overlays.
 *
 * Uses 7 bespoke Gongbi watercolor human-hand illustrations (400x300 canonical overlay space)
 * + 5 harmonized ink-and-watercolor anatomical vector plates covering all 71 verified acupoints.
 * Supports:
 * - Toggleable bone-measure guide lines (骨度标尺)
 * - Ink-ripple click feedback & keyboard focusability
 * - Thumb 3-point interactive switcher (大骨空 EX-UE5 / 明眼 / 凤眼) + 2021 vs pre-2021 location toggle
 */

import { useState } from 'react';
import legFrontImg from '../assets/gongbi/leg-front.jpg';
import thumbDetailImg from '../assets/gongbi/thumb-detail.jpg';
import headFaceImg from '../assets/gongbi/head-face.jpg';
import neckBackImg from '../assets/gongbi/neck-back.jpg';
import backSpineImg from '../assets/gongbi/back-spine.jpg';
import chestAbdomenImg from '../assets/gongbi/chest-abdomen.jpg';
import elbowArmImg from '../assets/gongbi/elbow-arm.jpg';
import type { AcupointRecord } from '../core/types';

export type LocalDiagramScene =
  | 'leg_front'
  | 'thumb_detail'
  | 'head_face'
  | 'neck_back'
  | 'back_spine'
  | 'chest_abdomen'
  | 'elbow_arm'
  | 'wrist_front'
  | 'hand_back'
  | 'hand_palm'
  | 'leg_back'
  | 'ankle_foot';

const SCENE_IMAGE_MAP: Partial<Record<LocalDiagramScene, { src: string; alt: string }>> = {
  leg_front: { src: legFrontImg, alt: '宋代工笔淡彩屈膝四横指比量取穴图' },
  thumb_detail: { src: thumbDetailImg, alt: '宋代工笔淡彩拇指掌指与指间关节轻揉取穴图' },
  head_face: { src: headFaceImg, alt: '宋代工笔淡彩头面五官取穴手势图' },
  neck_back: { src: neckBackImg, alt: '宋代工笔淡彩枕项后颈拇指取穴图' },
  back_spine: { src: backSpineImg, alt: '宋代工笔淡彩肩背脊柱二横指比量图' },
  chest_abdomen: { src: chestAbdomenImg, alt: '宋代工笔淡彩胸腹四横指比量图' },
  elbow_arm: { src: elbowArmImg, alt: '宋代工笔淡彩屈肘按揉取穴图' },
};

export interface LocalDiagramSpec {
  scene: LocalDiagramScene;
  /** Target point coordinates in canonical 400x300 overlay viewBox */
  target: { x: number; y: number };
  /** Optional multi-point cluster offsets (e.g. 四神聪 EX-HN1, 膝眼 EX-LE5, 腰痛点 EX-UE7, 夹脊 EX-B2) */
  clusterOffsets?: [number, number][];
  /** Leader line endpoint & caption anchor */
  captionPos: { x: number; y: number; anchor?: 'start' | 'middle' | 'end' };
  /** Secondary anatomical guide point (optional) */
  guidePoint?: { x: number; y: number; label: string; lx: number; ly: number };
  /** Measure caliper hint text */
  measureLabel: string;
  /** Short anatomical header tag */
  refTag: string;
  /** Show vertical 4-finger caliper on leg_front or chest_abdomen */
  caliper?: { x: number; y1: number; y2: number; label: string };
}

export const ACUPOINT_LOCAL_DIAGRAMS: Record<string, LocalDiagramSpec> = {
  // === 1. leg_front (gongbi-zusanli.jpg) ===
  ST36: {
    scene: 'leg_front',
    target: { x: 178, y: 180 },
    captionPos: { x: 112, y: 208, anchor: 'end' },
    guidePoint: { x: 174, y: 116, label: '外膝眼', lx: 108, ly: 94 },
    caliper: { x: 309, y1: 124, y2: 172, label: '四横指' },
    measureLabel: '四指并拢平贴外膝眼（犊鼻）下方 3 寸，胫骨前嵴外一横指',
    refTag: '膝下四横指 · 3 寸',
  },
  GB34: {
    scene: 'leg_front',
    target: { x: 202, y: 146 },
    captionPos: { x: 112, y: 148, anchor: 'end' },
    guidePoint: { x: 174, y: 116, label: '外膝眼', lx: 108, ly: 94 },
    measureLabel: '屈膝，触摸小腿外侧膝下骨突（腓骨头）前下方凹陷中',
    refTag: '腓骨头前下方',
  },
  'EX-LE6': {
    scene: 'leg_front',
    target: { x: 200, y: 184 },
    captionPos: { x: 114, y: 202, anchor: 'end' },
    guidePoint: { x: 202, y: 146, label: '阳陵泉', lx: 112, ly: 132 },
    measureLabel: '小腿外侧上部，腓骨小头前下方凹陷（阳陵泉）直下约 2 寸压痛点',
    refTag: '阳陵泉下 2 寸',
  },
  'EX-LE2': {
    scene: 'leg_front',
    target: { x: 168, y: 66 },
    captionPos: { x: 110, y: 68, anchor: 'end' },
    measureLabel: '屈膝，髌骨上缘正中上方凹陷中（拇指指腹轻揉）',
    refTag: '髌底中点上方',
  },
  'EX-LE5': {
    scene: 'leg_front',
    target: { x: 166, y: 116 },
    clusterOffsets: [
      [-12, 0],
      [8, 0],
    ],
    captionPos: { x: 106, y: 118, anchor: 'end' },
    measureLabel: '屈膝，髌韧带内外两侧凹陷（内膝眼 EX-LE4 与外膝眼 ST35 合称双膝眼）',
    refTag: '屈膝内外双凹陷',
  },
  SP10: {
    scene: 'leg_front',
    target: { x: 184, y: 42 },
    captionPos: { x: 114, y: 46, anchor: 'end' },
    measureLabel: '屈膝，对侧掌心覆于髌骨，拇指端所指髌底内侧端上 2 寸股内侧肌隆起处',
    refTag: '髌内上 2 寸',
  },
  SP9: {
    scene: 'leg_front',
    target: { x: 152, y: 146 },
    captionPos: { x: 108, y: 148, anchor: 'end' },
    measureLabel: '拇指沿小腿内侧胫骨内缘向上推至胫骨内侧髁下缘拐角凹陷处',
    refTag: '胫骨内侧髁下凹',
  },
  ST40: {
    scene: 'leg_front',
    target: { x: 186, y: 226 },
    captionPos: { x: 116, y: 232, anchor: 'end' },
    measureLabel: '外膝眼与外踝尖连线中点（外踝尖上 8 寸），胫骨前缘外约二横指',
    refTag: '外踝上 8 寸',
  },
  SP6: {
    scene: 'ankle_foot',
    target: { x: 224, y: 54 },
    captionPos: { x: 304, y: 58, anchor: 'start' },
    guidePoint: { x: 230, y: 126, label: '内踝尖', lx: 304, ly: 132 },
    caliper: { x: 248, y1: 54, y2: 126, label: '三寸（四横指）' },
    measureLabel: '内踝尖直上四横指（3 寸），紧贴胫骨内侧缘后际（孕妇禁按）',
    refTag: '内踝上四横指 · 3 寸',
  },

  // === 2. thumb_detail (gongbi-thumb.jpg) ===
  'EX-UE5': {
    scene: 'thumb_detail',
    target: { x: 198, y: 182 },
    captionPos: { x: 268, y: 215, anchor: 'start' },
    guidePoint: { x: 200, y: 110, label: '指间横纹', lx: 126, ly: 128 },
    measureLabel: '2021 国标定位：拇指第 1 掌指关节背面中点（可勾选对照旧版指间关节中点）',
    refTag: '2021 国标掌指关节',
  },
  'TRAD-MINGYAN': {
    scene: 'thumb_detail',
    target: { x: 219, y: 110 },
    captionPos: { x: 272, y: 88, anchor: 'start' },
    guidePoint: { x: 200, y: 110, label: '指间横纹', lx: 126, ly: 128 },
    measureLabel: '依《管氏针灸菁华拾珍》取拇指指间关节横纹尺侧端（靠食指侧），日常可与凤眼双侧轻捏',
    refTag: '古籍奇穴 · 尺侧端',
  },
  'TRAD-FENGYAN': {
    scene: 'thumb_detail',
    target: { x: 181, y: 110 },
    captionPos: { x: 112, y: 88, anchor: 'end' },
    guidePoint: { x: 200, y: 110, label: '指间横纹', lx: 126, ly: 128 },
    measureLabel: '依《管氏针灸菁华拾珍》取拇指指间关节横纹桡侧端（外侧），常与明眼对捏轻揉',
    refTag: '古籍奇穴 · 桡侧端',
  },

  // === 3. head_face (head-face.jpg) ===
  GV20: {
    scene: 'head_face',
    target: { x: 188, y: 38 },
    captionPos: { x: 102, y: 44, anchor: 'end' },
    measureLabel: '两耳尖直上连线与头顶正中线交点（前发际直上 5 寸）',
    refTag: '两耳尖直上交汇',
  },
  'EX-HN1': {
    scene: 'head_face',
    target: { x: 188, y: 38 },
    clusterOffsets: [
      [0, -14],
      [0, 14],
      [-17, 0],
      [17, 0],
    ],
    captionPos: { x: 100, y: 46, anchor: 'end' },
    measureLabel: '围绕百会前、后、左、右各旁开 1 寸（约一拇指宽），共 4 穴组合',
    refTag: '百会四周各 1 寸',
  },
  'GV24+': {
    scene: 'head_face',
    target: { x: 188, y: 123 },
    captionPos: { x: 104, y: 106, anchor: 'end' },
    measureLabel: '两眉头连线正中点凹陷中（食指或中指指腹轻揉）',
    refTag: '两眉头正中',
  },
  BL2: {
    scene: 'head_face',
    target: { x: 171, y: 121 },
    captionPos: { x: 102, y: 116, anchor: 'end' },
    measureLabel: '眉头内侧端凹陷（额切迹处），施力限眉骨上缘、避开眼球',
    refTag: '眉头眶上缘',
  },
  'EX-HN4': {
    scene: 'head_face',
    target: { x: 155, y: 117 },
    captionPos: { x: 96, y: 102, anchor: 'end' },
    measureLabel: '目正视，瞳孔直上眉毛中点处（贴眉骨轻抹，勿压眼球）',
    refTag: '瞳孔直上眉中',
  },
  'EX-HN5': {
    scene: 'head_face',
    target: { x: 245, y: 133 },
    captionPos: { x: 306, y: 98, anchor: 'start' },
    measureLabel: '眉梢与目外眦之间中点向后约一横指颞部凹陷中（翼点区须轻柔）',
    refTag: '眉梢外眦后一指',
  },
  'EX-HN6': {
    scene: 'head_face',
    target: { x: 118, y: 132 },
    captionPos: { x: 86, y: 132, anchor: 'end' },
    measureLabel: '将耳廓向前对折，耳廓上方最高尖端正中处',
    refTag: '折耳最高尖端',
  },
  'EX-HN8': {
    scene: 'head_face',
    target: { x: 176, y: 165 },
    captionPos: { x: 102, y: 166, anchor: 'end' },
    measureLabel: '鼻翼软骨与鼻甲交界处，近鼻唇沟上端尽处（俗称鼻通）',
    refTag: '鼻唇沟上端',
  },
  LI20: {
    scene: 'head_face',
    target: { x: 173, y: 179 },
    captionPos: { x: 102, y: 184, anchor: 'end' },
    measureLabel: '鼻翼外缘中点旁开，当鼻唇沟凹陷中',
    refTag: '鼻翼外缘鼻唇沟',
  },
  GV26: {
    scene: 'head_face',
    target: { x: 188, y: 192 },
    captionPos: { x: 104, y: 204, anchor: 'end' },
    measureLabel: '人中沟上 1/3 与下 2/3 交点（清醒轻触参考，遇晕厥先拨 120）',
    refTag: '人中沟上 1/3',
  },

  // === 4. neck_back (neck-back.jpg) ===
  TE17: {
    scene: 'neck_back',
    target: { x: 246, y: 166 },
    captionPos: { x: 312, y: 146, anchor: 'start' },
    measureLabel: '耳垂后方，乳突下端与下颌角之间凹陷中（邻近面神经宜轻揉）',
    refTag: '耳垂后乳突前',
  },
  'EX-HN14': {
    scene: 'neck_back',
    target: { x: 238, y: 178 },
    captionPos: { x: 316, y: 172, anchor: 'start' },
    guidePoint: { x: 246, y: 166, label: '翳风', lx: 304, ly: 142 },
    measureLabel: '项部，翳风后 1 寸（乳突后下方凹陷中）',
    refTag: '翳风后 1 寸',
  },
  'GB-ANMIAN': {
    scene: 'neck_back',
    target: { x: 233, y: 182 },
    captionPos: { x: 112, y: 178, anchor: 'end' },
    guidePoint: { x: 222, y: 186, label: '风池', lx: 112, ly: 204 },
    measureLabel: '项部，耳后翳风与枕下风池连线的中点（2021 国标新增）',
    refTag: '翳风风池中点',
  },
  GB20: {
    scene: 'neck_back',
    target: { x: 222, y: 186 },
    captionPos: { x: 108, y: 196, anchor: 'end' },
    measureLabel: '枕骨之下，胸锁乳突肌上端与斜方肌上端之间凹陷，朝对侧眼眶方向轻顶',
    refTag: '枕下两大筋间',
  },
  BL10: {
    scene: 'neck_back',
    target: { x: 212, y: 200 },
    captionPos: { x: 108, y: 214, anchor: 'end' },
    measureLabel: '颈后区，横平第 2 颈椎棘突上际，斜方肌外缘凹陷（后发际正中旁开 1.3 寸）',
    refTag: '大筋外缘凹陷',
  },
  GV14: {
    scene: 'neck_back',
    target: { x: 200, y: 242 },
    captionPos: { x: 108, y: 248, anchor: 'end' },
    measureLabel: '低头摸颈后最突出骨节（第 7 颈椎棘突）正下方凹陷中',
    refTag: '低头最凸棘突下',
  },
  'EX-B1': {
    scene: 'neck_back',
    target: { x: 214, y: 242 },
    captionPos: { x: 306, y: 254, anchor: 'start' },
    guidePoint: { x: 200, y: 242, label: '大椎', lx: 116, ly: 246 },
    measureLabel: '第 7 颈椎棘突下（大椎）旁开 0.5 寸（约半拇指宽）',
    refTag: '大椎旁开 0.5 寸',
  },

  // === 5. back_spine (back-spine.jpg) ===
  GB21: {
    scene: 'back_spine',
    target: { x: 132, y: 46 },
    captionPos: { x: 86, y: 44, anchor: 'end' },
    measureLabel: '第 7 颈椎棘突与肩峰最外侧点连线中点（肩上肌肉隆起处，孕妇禁按）',
    refTag: '大椎与肩峰中点',
  },
  BL13: {
    scene: 'back_spine',
    target: { x: 176, y: 96 },
    captionPos: { x: 86, y: 98, anchor: 'end' },
    measureLabel: '第 3 胸椎棘突下，后正中线旁开 1.5 寸（约食中二横指宽）',
    refTag: 'T3 旁开二横指',
  },
  SI11: {
    scene: 'back_spine',
    target: { x: 142, y: 112 },
    captionPos: { x: 78, y: 118, anchor: 'end' },
    measureLabel: '肩胛冈中点与肩胛骨下角连线上 1/3 与下 2/3 交点凹陷中',
    refTag: '肩胛窝上 1/3',
  },
  'EX-B2': {
    scene: 'back_spine',
    target: { x: 188, y: 146 },
    clusterOffsets: [
      [0, -24],
      [0, 0],
      [0, 24],
    ],
    captionPos: { x: 88, y: 152, anchor: 'end' },
    measureLabel: '第 1 胸椎至第 5 腰椎棘突下，后正中线两侧旁开 0.5 寸（华佗夹脊组穴）',
    refTag: '脊柱旁开 0.5 寸',
  },
  BL23: {
    scene: 'back_spine',
    target: { x: 176, y: 228 },
    captionPos: { x: 86, y: 228, anchor: 'end' },
    measureLabel: '与前腹肚脐水平相平（第 2 腰椎棘突下），旁开 1.5 寸（二横指）',
    refTag: '平脐旁开 1.5 寸',
  },
  'EX-B7': {
    scene: 'back_spine',
    target: { x: 152, y: 258 },
    captionPos: { x: 86, y: 262, anchor: 'end' },
    measureLabel: '第 4 腰椎棘突下旁开约 3.5 寸腰窝明显凹陷中',
    refTag: 'L4 旁开腰窝凹陷',
  },
  'EX-B8': {
    scene: 'back_spine',
    target: { x: 200, y: 274 },
    captionPos: { x: 304, y: 274, anchor: 'start' },
    measureLabel: '腰部后正中线上，第 5 腰椎棘突下凹陷中（孕妇禁按）',
    refTag: 'L5 棘突下正中',
  },
  GB30: {
    scene: 'back_spine',
    target: { x: 132, y: 282 },
    captionPos: { x: 76, y: 284, anchor: 'end' },
    measureLabel: '侧卧屈股，股骨大转子最凸点与骶管裂孔连线外 1/3 与内 2/3 交点',
    refTag: '臀外上象限 1/3',
  },

  // === 6. chest_abdomen (chest-abdomen.jpg) ===
  CV17: {
    scene: 'chest_abdomen',
    target: { x: 200, y: 112 },
    captionPos: { x: 102, y: 114, anchor: 'end' },
    measureLabel: '胸部前正中线上，横平第 4 肋间隙（男性约两乳头连线中点）',
    refTag: '胸骨正中第 4 肋间',
  },
  CV12: {
    scene: 'chest_abdomen',
    target: { x: 200, y: 150 },
    captionPos: { x: 102, y: 154, anchor: 'end' },
    guidePoint: { x: 200, y: 194, label: '脐中', lx: 116, ly: 196 },
    measureLabel: '上腹部前正中线，肚脐直上 4 寸（胸骨下端剑突与脐中连线中点）',
    refTag: '脐上 4 寸',
  },
  ST25: {
    scene: 'chest_abdomen',
    target: { x: 166, y: 194 },
    captionPos: { x: 96, y: 196, anchor: 'end' },
    guidePoint: { x: 200, y: 194, label: '脐中', lx: 294, ly: 174 },
    measureLabel: '腹部横平肚脐，前正中线左右旁开 2 寸（约三横指，孕妇禁按）',
    refTag: '脐旁三横指 · 2 寸',
  },
  CV6: {
    scene: 'chest_abdomen',
    target: { x: 200, y: 212 },
    captionPos: { x: 102, y: 216, anchor: 'end' },
    guidePoint: { x: 200, y: 194, label: '脐中', lx: 112, ly: 186 },
    measureLabel: '下腹部前正中线，肚脐直下 1.5 寸（约二横指，孕妇禁按）',
    refTag: '脐下二横指 · 1.5 寸',
  },
  CV4: {
    scene: 'chest_abdomen',
    target: { x: 200, y: 234 },
    captionPos: { x: 102, y: 242, anchor: 'end' },
    guidePoint: { x: 200, y: 194, label: '脐中', lx: 112, ly: 186 },
    caliper: { x: 292, y1: 196, y2: 234, label: '四横指' },
    measureLabel: '下腹部前正中线，肚脐直下 3 寸（四横指下缘，孕妇禁按）',
    refTag: '脐下四横指 · 3 寸',
  },

  // === 7. elbow_arm (elbow-arm.jpg) ===
  LU5: {
    scene: 'elbow_arm',
    target: { x: 206, y: 155 },
    captionPos: { x: 120, y: 194, anchor: 'end' },
    measureLabel: '微屈肘，肘横纹上肱二头肌腱外侧（桡侧）缘凹陷中',
    refTag: '肘纹肌腱外侧',
  },
  LI11: {
    scene: 'elbow_arm',
    target: { x: 188, y: 162 },
    captionPos: { x: 114, y: 186, anchor: 'end' },
    measureLabel: '屈肘成直角，肘横纹外侧端与肱骨外上髁连线中点凹陷',
    refTag: '屈肘外侧尽头',
  },
  HT3: {
    scene: 'elbow_arm',
    target: { x: 222, y: 166 },
    captionPos: { x: 140, y: 220, anchor: 'end' },
    measureLabel: '屈肘，横平肘横纹，肱骨内上髁前缘（肘横纹内侧端凹陷）',
    refTag: '肘纹内侧端',
  },
  LI10: {
    scene: 'elbow_arm',
    target: { x: 248, y: 196 },
    captionPos: { x: 318, y: 246, anchor: 'start' },
    guidePoint: { x: 188, y: 162, label: '曲池', lx: 114, ly: 186 },
    measureLabel: '前臂后外侧，曲池与阳溪连线上，肘横纹下 2 寸（约三横指）',
    refTag: '曲池下三横指',
  },

  // === 8. wrist_front (Gongbi Vector Plate) ===
  PC6: {
    scene: 'wrist_front',
    target: { x: 196, y: 150 },
    captionPos: { x: 96, y: 150, anchor: 'end' },
    guidePoint: { x: 196, y: 214, label: '腕横纹', lx: 102, ly: 218 },
    caliper: { x: 298, y1: 150, y2: 214, label: '三横指' },
    measureLabel: '前臂掌侧，腕掌远端横纹直上 2 寸（三横指），两肌腱之间',
    refTag: '腕上三横指 · 2 寸',
  },
  LU7: {
    scene: 'wrist_front',
    target: { x: 158, y: 168 },
    captionPos: { x: 86, y: 170, anchor: 'end' },
    guidePoint: { x: 158, y: 214, label: '腕横纹', lx: 88, ly: 218 },
    measureLabel: '两手虎口自然交叉，食指尖所达桡骨茎突上方 1.5 寸凹陷',
    refTag: '虎口交叉食指处',
  },
  LU9: {
    scene: 'wrist_front',
    target: { x: 158, y: 214 },
    captionPos: { x: 86, y: 216, anchor: 'end' },
    measureLabel: '腕掌侧横纹桡侧（拇指侧）端，桡动脉搏动旁凹陷（轻柔避重压动脉）',
    refTag: '腕纹拇指侧端',
  },
  HT7: {
    scene: 'wrist_front',
    target: { x: 234, y: 214 },
    captionPos: { x: 316, y: 216, anchor: 'start' },
    measureLabel: '腕掌侧远端横纹尺侧（小指侧）端，尺侧腕屈肌腱桡侧缘凹陷',
    refTag: '腕纹小指侧端',
  },

  // === 9. hand_back (Gongbi Vector Plate) ===
  LI4: {
    scene: 'hand_back',
    target: { x: 160, y: 166 },
    captionPos: { x: 88, y: 164, anchor: 'end' },
    measureLabel: '手背第 2 掌骨桡侧中点，对侧拇指朝掌骨方向斜按（孕妇禁按）',
    refTag: '第 2 掌骨中点',
  },
  TE5: {
    scene: 'hand_back',
    target: { x: 196, y: 266 },
    captionPos: { x: 102, y: 268, anchor: 'end' },
    guidePoint: { x: 196, y: 222, label: '腕背横纹', lx: 102, ly: 224 },
    measureLabel: '前臂后区，腕背远端横纹上 2 寸（三横指），尺骨与桡骨间隙中点',
    refTag: '腕背上三横指',
  },
  'EX-UE8': {
    scene: 'hand_back',
    target: { x: 176, y: 156 },
    captionPos: { x: 96, y: 134, anchor: 'end' },
    measureLabel: '手背第 2、3 掌骨之间，掌指关节后约 0.5 寸凹陷（俗称落枕穴）',
    refTag: '第 2-3 掌骨间',
  },
  'EX-UE7': {
    scene: 'hand_back',
    target: { x: 196, y: 184 },
    clusterOffsets: [
      [-18, 0],
      [18, 0],
    ],
    captionPos: { x: 306, y: 184, anchor: 'start' },
    measureLabel: '手背第 2、3 及第 4、5 掌骨之间，腕背横纹与掌指关节中点（单手 2 穴）',
    refTag: '手背两处压痛点',
  },
  'EX-UE6': {
    scene: 'hand_back',
    target: { x: 244, y: 102 },
    captionPos: { x: 312, y: 100, anchor: 'start' },
    measureLabel: '小指背侧，近侧指间关节横纹中点处',
    refTag: '小指背近侧关节',
  },
  'EX-UE9': {
    scene: 'hand_back',
    target: { x: 196, y: 122 },
    clusterOffsets: [
      [-40, 12],
      [-16, -6],
      [10, -4],
      [34, 6],
    ],
    captionPos: { x: 312, y: 128, anchor: 'start' },
    measureLabel: '微握拳，手背第 1–5 指间指蹼缘后方赤白肉际处（单手 4 穴）',
    refTag: '手背四指缝间',
  },
  SI3: {
    scene: 'hand_back',
    target: { x: 246, y: 154 },
    captionPos: { x: 314, y: 154, anchor: 'start' },
    measureLabel: '微握拳，手内侧第 5 掌指关节尺侧近端远端掌横纹头赤白肉际凹陷',
    refTag: '握拳掌纹尽头',
  },

  // === 10. hand_palm (Gongbi Vector Plate) ===
  PC8: {
    scene: 'hand_palm',
    target: { x: 198, y: 168 },
    captionPos: { x: 104, y: 168, anchor: 'end' },
    measureLabel: '自然握拳屈指，中指指尖轻抵掌心第 2、3 掌骨间处',
    refTag: '握拳中指尖处',
  },
  LU10: {
    scene: 'hand_palm',
    target: { x: 142, y: 186 },
    captionPos: { x: 86, y: 192, anchor: 'end' },
    measureLabel: '手外侧，第 1 掌骨桡侧中点赤白肉际处（大鱼际外缘中点）',
    refTag: '大鱼际边中点',
  },
  'EX-UE11': {
    scene: 'hand_palm',
    target: { x: 198, y: 46 },
    clusterOffsets: [
      [-64, 58],
      [-28, 8],
      [0, -4],
      [26, 6],
      [48, 28],
    ],
    captionPos: { x: 312, y: 54, anchor: 'start' },
    measureLabel: '十指尖端距指甲游离缘 0.1 寸（居家仅轻捏，严禁放血或延误 120）',
    refTag: '十指尖端 0.1 寸',
  },

  // === 11. leg_back (Gongbi Vector Plate) ===
  BL40: {
    scene: 'leg_back',
    target: { x: 196, y: 102 },
    captionPos: { x: 102, y: 104, anchor: 'end' },
    measureLabel: '微屈膝，膝后区腘窝横纹正中点（邻近腘血管神经宜轻柔）',
    refTag: '腘横纹正中',
  },
  BL57: {
    scene: 'leg_back',
    target: { x: 196, y: 196 },
    captionPos: { x: 102, y: 198, anchor: 'end' },
    measureLabel: '微踮脚，小腿后面腓肠肌两肌腹下方呈现「人字纹」顶点凹陷中',
    refTag: '小腿人字纹顶点',
  },

  // === 12. ankle_foot (Gongbi Vector Plate) ===
  KI1: {
    scene: 'ankle_foot',
    target: { x: 198, y: 222 },
    captionPos: { x: 100, y: 234, anchor: 'end' },
    measureLabel: '足底前 1/3 与后 2/3 交界，屈足卷趾时足心最凹陷处（足底面）',
    refTag: '足底前 1/3 凹陷',
  },
  KI3: {
    scene: 'ankle_foot',
    target: { x: 214, y: 126 },
    captionPos: { x: 306, y: 116, anchor: 'start' },
    guidePoint: { x: 230, y: 126, label: '内踝尖', lx: 306, ly: 144 },
    measureLabel: '踝后内侧，内踝尖与跟腱之间连线中点凹陷中',
    refTag: '内踝与跟腱中点',
  },
  KI6: {
    scene: 'ankle_foot',
    target: { x: 224, y: 158 },
    captionPos: { x: 312, y: 164, anchor: 'start' },
    guidePoint: { x: 230, y: 126, label: '内踝尖', lx: 312, ly: 128 },
    measureLabel: '足内侧，内踝尖正下方 1 寸内踝下缘边际凹陷中',
    refTag: '内踝尖下 1 寸',
  },
  BL60: {
    scene: 'ankle_foot',
    target: { x: 178, y: 126 },
    captionPos: { x: 96, y: 120, anchor: 'end' },
    guidePoint: { x: 162, y: 126, label: '外踝尖', lx: 96, ly: 146 },
    measureLabel: '踝后外侧，外踝尖与跟腱之间凹陷中（孕妇禁按）',
    refTag: '外踝与跟腱中点',
  },
  SP4: {
    scene: 'ankle_foot',
    target: { x: 228, y: 190 },
    captionPos: { x: 314, y: 194, anchor: 'start' },
    measureLabel: '足内侧缘，第 1 跖骨底前下方赤白肉际凹陷处',
    refTag: '第 1 跖骨底前下',
  },
  LR3: {
    scene: 'ankle_foot',
    target: { x: 204, y: 192 },
    captionPos: { x: 102, y: 186, anchor: 'end' },
    measureLabel: '足背第 1、2 跖骨间，沿趾缝向上推至两骨结合部前方凹陷',
    refTag: '1-2 趾缝推至骨尽',
  },
  LR2: {
    scene: 'ankle_foot',
    target: { x: 204, y: 242 },
    captionPos: { x: 312, y: 244, anchor: 'start' },
    measureLabel: '足背第 1、2 趾间，趾蹼缘后方赤白肉际处',
    refTag: '1-2 趾蹼缘后方',
  },
  ST44: {
    scene: 'ankle_foot',
    target: { x: 178, y: 242 },
    captionPos: { x: 98, y: 246, anchor: 'end' },
    measureLabel: '足背第 2、3 趾间，趾蹼缘后方赤白肉际凹陷中',
    refTag: '2-3 趾蹼缘后方',
  },
  'EX-LE10': {
    scene: 'ankle_foot',
    target: { x: 200, y: 236 },
    clusterOffsets: [
      [18, 2],
      [4, 4],
      [-10, 4],
      [-24, 2],
    ],
    captionPos: { x: 314, y: 238, anchor: 'start' },
    measureLabel: '足背五趾间趾蹼缘后方赤白肉际处（单足 4 穴，合称八风）',
    refTag: '足背四趾缝间',
  },
};

function VectorGongbiBackdrop({ scene }: { scene: LocalDiagramScene }) {
  switch (scene) {
    case 'wrist_front':
      return (
        <g>
          <defs>
            <linearGradient id="gvSkinW" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e6d3b7" />
              <stop offset="50%" stopColor="#f6ecda" />
              <stop offset="100%" stopColor="#e2cca9" />
            </linearGradient>
            <linearGradient id="gvHandW" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#faefe0" />
              <stop offset="100%" stopColor="#e5cfa9" />
            </linearGradient>
          </defs>
          <path
            d="M 152 24 C 154 96 156 160 156 214 L 146 286 L 248 286 L 236 214 C 236 160 238 96 242 24 Z"
            fill="url(#gvSkinW)"
            stroke="#5a4938"
            strokeWidth="1.4"
          />
          <path d="M 156 214 Q 196 220 236 214" fill="none" stroke="#6d5844" strokeWidth="1.35" />
          <path d="M 188 64 L 190 214 M 204 64 L 202 214" fill="none" stroke="#85705a" strokeWidth="0.95" opacity="0.6" />
          {/* Natural tapered 3-finger hand laying horizontally above wrist crease */}
          <g transform="translate(202, 182)">
            <path
              d="M 42 -26 C 62 -36 86 -36 116 -24 L 166 -12 L 166 42 L 106 38 C 74 36 52 34 40 28 Z"
              fill="url(#gvHandW)"
              stroke="#684a34"
              strokeWidth="1.3"
            />
            <path d="M 44 -24 L -16 -22 C -28 -22 -30 -16 -28 -12 C -26 -8 -20 -8 -12 -8 L 44 -8 Z" fill="url(#gvHandW)" stroke="#684a34" strokeWidth="1.25" />
            <path d="M 44 -7 L -22 -5 C -33 -5 -35 1 -33 5 C -31 9 -24 9 -14 9 L 44 9 Z" fill="url(#gvHandW)" stroke="#684a34" strokeWidth="1.25" />
            <path d="M 44 10 L -14 12 C -24 12 -26 17 -24 21 C -22 25 -15 25 -8 25 L 44 25 Z" fill="url(#gvHandW)" stroke="#684a34" strokeWidth="1.25" />
          </g>
        </g>
      );
    case 'hand_back':
    case 'hand_palm':
      return (
        <g>
          <defs>
            <linearGradient id="gvHandH" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#e5d1b4" />
              <stop offset="48%" stopColor="#f6ecda" />
              <stop offset="100%" stopColor="#e0c9a8" />
            </linearGradient>
          </defs>
          <path
            d="M 158 292 L 154 222 C 134 210 116 184 120 160 C 124 140 138 144 150 162 L 156 154 L 158 72 C 159 54 174 54 175 72 L 178 134 L 186 50 C 188 34 203 34 204 50 L 206 132 L 216 58 C 218 44 233 46 232 62 L 228 138 L 242 88 C 245 76 258 80 256 94 L 246 172 C 244 202 238 220 236 226 L 234 292 Z"
            fill="url(#gvHandH)"
            stroke="#5a4938"
            strokeWidth="1.4"
          />
          {scene === 'hand_back' ? (
            <>
              <path d="M 168 136 L 172 214 M 196 134 L 196 214 M 220 140 L 216 214" fill="none" stroke="#85705a" strokeWidth="0.9" opacity="0.55" />
              <path d="M 156 222 Q 196 226 236 222" fill="none" stroke="#6d5844" strokeWidth="1.2" />
            </>
          ) : (
            <>
              <path d="M 156 168 Q 196 158 242 152 M 156 182 Q 190 198 184 222" fill="none" stroke="#7c6650" strokeWidth="1.1" opacity="0.65" />
            </>
          )}
        </g>
      );
    case 'leg_back':
      return (
        <g>
          <defs>
            <linearGradient id="gvCalf" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e3ceb1" />
              <stop offset="50%" stopColor="#f5ebd7" />
              <stop offset="100%" stopColor="#dfcaa9" />
            </linearGradient>
          </defs>
          <path
            d="M 148 22 L 244 22 L 242 104 C 254 146 246 196 224 236 L 218 286 L 174 286 L 168 236 C 146 196 138 146 150 104 Z"
            fill="url(#gvCalf)"
            stroke="#5a4938"
            strokeWidth="1.4"
          />
          <path d="M 152 102 Q 196 110 240 102" fill="none" stroke="#6d5844" strokeWidth="1.35" />
          <path d="M 164 152 Q 186 186 196 196 Q 206 186 228 152 M 196 196 L 196 280" fill="none" stroke="#7f6a54" strokeWidth="1.15" opacity="0.65" />
        </g>
      );
    case 'ankle_foot':
      return (
        <g>
          <defs>
            <linearGradient id="gvFoot" x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0%" stopColor="#e3ceb1" />
              <stop offset="50%" stopColor="#f5ebd7" />
              <stop offset="100%" stopColor="#dfc8a7" />
            </linearGradient>
          </defs>
          <path
            d="M 164 24 L 228 24 L 234 128 C 244 166 248 212 242 250 C 236 276 156 276 150 250 C 144 212 148 166 158 128 Z"
            fill="url(#gvFoot)"
            stroke="#5a4938"
            strokeWidth="1.4"
          />
          <ellipse cx={162} cy={126} rx={10} ry={12} fill="rgba(255,250,240,0.5)" stroke="#7c6752" strokeWidth="1.1" />
          <ellipse cx={230} cy={126} rx={10} ry={12} fill="rgba(255,250,240,0.5)" stroke="#7c6752" strokeWidth="1.1" />
          <path d="M 196 34 L 196 144" fill="none" stroke="#85705a" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
          <path d="M 168 236 L 166 266 M 186 238 L 186 268 M 204 238 L 204 268 M 222 234 L 224 264" fill="none" stroke="#6d5844" strokeWidth="1.15" opacity="0.7" />
        </g>
      );
    default:
      return null;
  }
}

interface AcupointLocalDiagramProps {
  acupoint: AcupointRecord;
  onSelectAcupoint?: (code: string) => void;
}

const THUMB_CLUSTER_CODES = ['EX-UE5', 'TRAD-MINGYAN', 'TRAD-FENGYAN'] as const;

export function AcupointLocalDiagram({
  acupoint,
  onSelectAcupoint,
}: AcupointLocalDiagramProps) {
  const [showGuides, setShowGuides] = useState(true);
  const [showOldDagu, setShowOldDagu] = useState(false);
  const [rippleSeq, setRippleSeq] = useState(0);

  const spec = ACUPOINT_LOCAL_DIAGRAMS[acupoint.code];
  if (!spec) return null;

  const imgInfo = SCENE_IMAGE_MAP[spec.scene];
  const isThumbScene = spec.scene === 'thumb_detail';

  const triggerRipple = () => {
    setRippleSeq((s) => s + 1);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(14);
      } catch {
        // Ignore unsupported devices
      }
    }
  };

  const leaderPath = `M ${spec.target.x} ${spec.target.y} L ${
    spec.captionPos.anchor === 'end'
      ? spec.captionPos.x + 18
      : spec.captionPos.anchor === 'start'
        ? spec.captionPos.x - 18
        : spec.captionPos.x
  } ${spec.captionPos.y - 4} H ${
    spec.captionPos.anchor === 'end'
      ? spec.captionPos.x + 5
      : spec.captionPos.anchor === 'start'
        ? spec.captionPos.x - 5
        : spec.captionPos.x
  }`;

  return (
    <figure className="gongbi-plate-wrap" aria-label={`${acupoint.nameZh}局部工笔取穴图`}>
      <div className="gongbi-plate-bar">
        <div className="gongbi-plate-meta">
          <span className="gongbi-tag-seal">{imgInfo ? '工笔手势图' : '局部取穴图'}</span>
          <span className="gongbi-ref-text">{spec.refTag}</span>
        </div>

        <button
          type="button"
          className="rule-switch-btn"
          aria-pressed={showGuides}
          onClick={() => setShowGuides((v) => !v)}
        >
          <span className="rule-track" aria-hidden="true" />
          <span>骨度标尺</span>
        </button>
      </div>

      <div className={`gongbi-art-frame ${showGuides ? '' : 'hide-guides'}`}>
        {imgInfo && (
          <img
            src={imgInfo.src}
            alt={imgInfo.alt}
            className="gongbi-art-img"
            draggable={false}
          />
        )}

        <svg
          viewBox="0 0 400 300"
          className="gongbi-overlay-svg"
          role="group"
          aria-label={`${acupoint.nameZh}（${acupoint.code}）定位标注层`}
        >
          {!imgInfo && <VectorGongbiBackdrop scene={spec.scene} />}
          {imgInfo && spec.scene === 'chest_abdomen' && (
            <g pointerEvents="none">
              <defs>
                <linearGradient id="abdomenBottomFade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f6efdc" stopOpacity="0" />
                  <stop offset="68%" stopColor="#f6efdc" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#f6efdc" stopOpacity="1" />
                </linearGradient>
              </defs>
              <rect x="0" y="246" width="400" height="54" fill="url(#abdomenBottomFade)" />
            </g>
          )}

          {/* Bone-measure guides layer */}
          <g className="guide-layer" pointerEvents="none">
            {spec.guidePoint && (
              <>
                <circle
                  cx={spec.guidePoint.x}
                  cy={spec.guidePoint.y}
                  r={3.2}
                  className="svg-guide-stroke"
                />
                <path
                  d={`M ${spec.guidePoint.x} ${spec.guidePoint.y} L ${spec.guidePoint.lx} ${spec.guidePoint.ly}`}
                  className="svg-guide-stroke"
                />
                <text
                  x={spec.guidePoint.lx}
                  y={spec.guidePoint.ly - 3}
                  textAnchor={spec.guidePoint.lx < spec.guidePoint.x ? 'end' : 'start'}
                  className="svg-guide-text"
                >
                  {spec.guidePoint.label}
                </text>
              </>
            )}

            {spec.caliper && (
              <>
                <path
                  d={`M ${spec.caliper.x - 14} ${spec.caliper.y1} H ${spec.caliper.x + 8} M ${spec.caliper.x - 14} ${spec.caliper.y2} H ${spec.caliper.x + 8}`}
                  className="svg-guide-stroke svg-dashed"
                />
                <path
                  d={`M ${spec.caliper.x} ${spec.caliper.y1} H ${spec.caliper.x + 9} M ${spec.caliper.x + 5} ${spec.caliper.y1} V ${spec.caliper.y2} M ${spec.caliper.x} ${spec.caliper.y2} H ${spec.caliper.x + 9}`}
                  className="svg-guide-stroke"
                />
                <text
                  x={spec.caliper.x + 19}
                  y={(spec.caliper.y1 + spec.caliper.y2) / 2}
                  textAnchor="middle"
                  className="svg-guide-text svg-vertical-text"
                >
                  {spec.caliper.label}
                </text>
              </>
            )}

            {isThumbScene && (
              <path d="M 181 110 H 219 M 200 101 V 119" className="svg-guide-stroke svg-dashed" />
            )}
          </g>

          {/* Optional pre-2021 Dagu Kong reference circle */}
          {acupoint.code === 'EX-UE5' && showOldDagu && (
            <g pointerEvents="none">
              <circle cx={200} cy={110} r={6} className="svg-guide-stroke svg-dashed" />
              <path d="M 200 104 V 74 L 182 60 H 154" className="svg-guide-stroke svg-dashed" />
              <text x={150} y={64} textAnchor="end" className="svg-guide-text">
                旧版中点
              </text>
            </g>
          )}

          {/* Active leader line & caption */}
          <path d={leaderPath} className="svg-leader-line" pointerEvents="none" />
          <text
            x={spec.captionPos.x}
            y={spec.captionPos.y}
            textAnchor={spec.captionPos.anchor ?? 'start'}
            className="svg-caption-text"
            pointerEvents="none"
          >
            {acupoint.nameZh}
          </text>

          {/* Interactive Thumb 3-Point Pins (大骨空 / 明眼 / 凤眼) */}
          {isThumbScene ? (
            THUMB_CLUSTER_CODES.map((code) => {
              const s = ACUPOINT_LOCAL_DIAGRAMS[code];
              const isCurrent = acupoint.code === code;
              const label =
                code === 'EX-UE5' ? '大骨空' : code === 'TRAD-MINGYAN' ? '明眼' : '凤眼';
              return (
                <g
                  key={code}
                  className="gongbi-pin"
                  transform={`translate(${s.target.x} ${s.target.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`切换至${label}`}
                  aria-pressed={isCurrent}
                  onClick={() => {
                    triggerRipple();
                    if (!isCurrent) onSelectAcupoint?.(code);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerRipple();
                      if (!isCurrent) onSelectAcupoint?.(code);
                    }
                  }}
                >
                  <circle className="pin-hit" r={16} />
                  {isCurrent && rippleSeq > 0 && (
                    <circle key={rippleSeq} className="pin-ripple" r={7} />
                  )}
                  <circle className="pin-halo" r={8.5} />
                  <circle className="pin-core" r={4.4} />
                </g>
              );
            })
          ) : spec.clusterOffsets ? (
            <g
              className="gongbi-pin"
              role="button"
              tabIndex={0}
              aria-label={`点按体验${acupoint.nameZh}`}
              aria-pressed={true}
              onClick={triggerRipple}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerRipple();
                }
              }}
            >
              {spec.clusterOffsets.map(([dx, dy], idx) => (
                <g key={idx} transform={`translate(${spec.target.x + dx} ${spec.target.y + dy})`}>
                  <circle className="pin-hit" r={12} />
                  {rippleSeq > 0 && <circle key={`${rippleSeq}_${idx}`} className="pin-ripple" r={6} />}
                  <circle className="pin-halo" r={7.5} />
                  <circle className="pin-core" r={3.8} />
                </g>
              ))}
            </g>
          ) : (
            <g
              className="gongbi-pin"
              transform={`translate(${spec.target.x} ${spec.target.y})`}
              role="button"
              tabIndex={0}
              aria-label={`点按体验${acupoint.nameZh}`}
              aria-pressed={true}
              onClick={triggerRipple}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerRipple();
                }
              }}
            >
              <circle className="pin-hit" r={18} />
              {rippleSeq > 0 && <circle key={rippleSeq} className="pin-ripple" r={7} />}
              <circle className="pin-halo" r={8.8} />
              <circle className="pin-core" r={4.5} />
            </g>
          )}
        </svg>
      </div>

      {/* Interactive thumb 3-point switcher + 2021 vs old toggle */}
      {isThumbScene && (
        <div className="thumb-inline-controls">
          <div className="thumb-switch-tabs" role="group" aria-label="拇指三穴快捷切换">
            {[
              { code: 'EX-UE5', label: '大骨空（国标）' },
              { code: 'TRAD-MINGYAN', label: '明眼（古籍）' },
              { code: 'TRAD-FENGYAN', label: '凤眼（古籍）' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                className={`thumb-switch-btn ${acupoint.code === item.code ? 'active' : ''}`}
                aria-pressed={acupoint.code === item.code}
                onClick={() => {
                  triggerRipple();
                  onSelectAcupoint?.(item.code);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {acupoint.code === 'EX-UE5' && (
            <label className="old-loc-toggle">
              <input
                type="checkbox"
                checked={showOldDagu}
                onChange={(e) => setShowOldDagu(e.target.checked)}
              />
              <span>对照旧版指间关节中点</span>
            </label>
          )}
        </div>
      )}

      <figcaption className="gongbi-caption">
        <span className="gongbi-caption-pill">取穴要领</span>
        <span>{spec.measureLabel}</span>
      </figcaption>
    </figure>
  );
}
