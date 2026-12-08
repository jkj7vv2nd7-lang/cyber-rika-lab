import { CustomChallengePayload, CustomStageParams, PlayableStageId, PlayerStats } from '../types';

export interface CustomParamDef {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface CustomStageSchema {
  stageId: PlayableStageId;
  code: string;
  subject: 'physics' | 'chemistry';
  title: string;
  params: CustomParamDef[];
  describeSolution: (p: CustomStageParams) => string;
}

export const CUSTOM_STAGE_SCHEMAS: CustomStageSchema[] = [
  {
    stageId: 'physics_1',
    code: 'PHYSICS 01',
    subject: 'physics',
    title: '斜方投射と放物運動',
    params: [
      { key: 'wallX', label: '壁の位置 x', unit: 'm', min: 20, max: 40, step: 1, defaultValue: 30 },
      { key: 'wallH', label: '壁の高さ h', unit: 'm', min: 10, max: 20, step: 0.5, defaultValue: 16.5 },
      { key: 'targetX', label: 'ターゲット位置 x', unit: 'm', min: 46, max: 60, step: 1, defaultValue: 55 },
      { key: 'targetY', label: 'ターゲット高さ y', unit: 'm', min: 8, max: 22, step: 0.5, defaultValue: 15.5 },
    ],
    describeSolution: (p) =>
      `壁 (x=${p.wallX}m, h=${p.wallH}m) を越えて (x=${p.targetX}m, y=${p.targetY}m) に命中させる設定`,
  },
  {
    stageId: 'physics_2',
    code: 'PHYSICS 02',
    subject: 'physics',
    title: '剛体のつり合い・モーメント',
    params: [
      { key: 'leftMass', label: '左おもりの質量 m₁', unit: 'kg', min: 2.0, max: 6.0, step: 0.5, defaultValue: 4.0 },
      { key: 'leftDist', label: '左おもりの腕の長さ L₁', unit: 'm', min: 1.5, max: 4.5, step: 0.5, defaultValue: 3.0 },
    ],
    describeSolution: (p) => {
      const torque = (p.leftMass * p.leftDist).toFixed(1);
      return `左モーメント m₁L₁ = ${torque} kg·m（右おもり 3kg なら L₂ = ${(Number(torque) / 3).toFixed(2)} m でつり合い）`;
    },
  },
  {
    stageId: 'physics_8',
    code: 'PHYSICS 08',
    subject: 'physics',
    title: 'コンデンサー回路パズル',
    params: [
      { key: 'vBat', label: '電源電圧 V', unit: 'V', min: 10, max: 18, step: 2, defaultValue: 12 },
      { key: 'vLimit', label: 'コンデンサー耐圧', unit: 'V', min: 8, max: 14, step: 1, defaultValue: 10 },
      { key: 'c0', label: '基本電気容量 C₀', unit: 'μF', min: 2, max: 8, step: 1, defaultValue: 4 },
      { key: 'epsR', label: '比誘電率 εr', unit: '', min: 2, max: 4, step: 1, defaultValue: 2 },
    ],
    describeSolution: (p) => {
      const targetC = ((p.c0 * p.epsR) / 2).toFixed(1);
      const safeV = (p.vBat / 2).toFixed(1);
      return `直列＋両誘電体で目標 C合成 = ${targetC} μF（分圧 ${safeV} V ≦ 耐圧 ${Math.max(p.vLimit, Math.ceil(p.vBat / 2) + 1)} V）`;
    },
  },
  {
    stageId: 'physics_9',
    code: 'PHYSICS 09',
    subject: 'physics',
    title: '直流回路（ホイートストンブリッジ）',
    params: [
      { key: 'r1', label: '抵抗 R₁', unit: 'Ω', min: 5, max: 20, step: 5, defaultValue: 10 },
      { key: 'r2', label: '抵抗 R₂', unit: 'Ω', min: 10, max: 30, step: 5, defaultValue: 20 },
      { key: 'r3', label: '抵抗 R₃', unit: 'Ω', min: 10, max: 30, step: 5, defaultValue: 15 },
    ],
    describeSolution: (p) => {
      const rx = (p.r2 * p.r3) / p.r1;
      const valid = rx >= 5 && rx <= 60;
      return valid
        ? `平衡条件 Rx = (R₂×R₃)/R₁ = ${rx.toFixed(1)} Ω（スライダー範囲内で解けます！）`
        : `平衡 Rx = ${rx.toFixed(1)} Ω（スライダー上限 60Ω を超えるため R₁ を大きく調整してください）`;
    },
  },
  {
    stageId: 'chem_1',
    code: 'CHEM 01',
    subject: 'chemistry',
    title: '中和滴定バトル',
    params: [
      { key: 'hclConc', label: '未知 HCl モル濃度 c', unit: 'mol/L', min: 0.06, max: 0.16, step: 0.01, defaultValue: 0.10 },
      { key: 'hclVol', label: 'HCl 体積 V', unit: 'mL', min: 8, max: 14, step: 1, defaultValue: 10 },
    ],
    describeSolution: (p) => {
      const ep = ((p.hclConc * p.hclVol) / 0.10).toFixed(1);
      return `0.10 mol/L NaOH の中和点（微紅色）は ${ep} mL（超過すると暴走！）`;
    },
  },
];

export const OFFICIAL_SAMPLE_CHALLENGES: { name: string; payload: CustomChallengePayload }[] = [
  {
    name: '先生からの挑戦状①：高い壁を越える斜方投射',
    payload: {
      stageId: 'physics_1',
      params: { wallX: 34, wallH: 19, targetX: 56, targetY: 14 },
      label: '先生からの挑戦状①',
    },
  },
  {
    name: '先生からの挑戦状②：高電圧コンデンサー設計',
    payload: {
      stageId: 'physics_8',
      params: { vBat: 16, vLimit: 10, c0: 6, epsR: 3 },
      label: '先生からの挑戦状②',
    },
  },
  {
    name: '先生からの挑戦状③：未知濃度 0.13 mol/L 中和滴定',
    payload: {
      stageId: 'chem_1',
      params: { hclConc: 0.13, hclVol: 10 },
      label: '先生からの挑戦状③',
    },
  },
];

export function encodeChallengeCode(payload: CustomChallengePayload): string {
  const compact = { s: payload.stageId, p: payload.params };
  const json = JSON.stringify(compact);
  const b64 = btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `LB1-${b64}`;
}

export function decodeChallengeCode(raw: string): CustomChallengePayload | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('LB1-')) return null;
  try {
    const b64 = trimmed.slice(4).replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const json = decodeURIComponent(escape(atob(b64 + pad)));
    const parsed = JSON.parse(json) as { s?: string; p?: Record<string, unknown> };
    if (!parsed || typeof parsed.s !== 'string' || !parsed.p || typeof parsed.p !== 'object') {
      return null;
    }
    const schema = CUSTOM_STAGE_SCHEMAS.find((sc) => sc.stageId === parsed.s);
    if (!schema) return null;

    const cleanParams: CustomStageParams = {};
    for (const def of schema.params) {
      const val = Number(parsed.p[def.key]);
      if (Number.isFinite(val)) {
        cleanParams[def.key] = Math.max(def.min, Math.min(def.max, val));
      } else {
        cleanParams[def.key] = def.defaultValue;
      }
    }
    return { stageId: schema.stageId, params: cleanParams };
  } catch {
    return null;
  }
}

export function getDefaultParamsForStage(stageId: PlayableStageId): CustomStageParams {
  const schema = CUSTOM_STAGE_SCHEMAS.find((s) => s.stageId === stageId) ?? CUSTOM_STAGE_SCHEMAS[0];
  const out: CustomStageParams = {};
  for (const p of schema.params) {
    out[p.key] = p.defaultValue;
  }
  return out;
}

export function isStageUnlockedForCustom(stats: PlayerStats, stageId: PlayableStageId): boolean {
  return stats.clearedStages.includes(stageId);
}
