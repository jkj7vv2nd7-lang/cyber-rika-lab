import { PLAYABLE_STAGES, getStageById } from '../data/curriculum';
import { CustomStageParams, PlayerStats, StageMeta } from '../types';

export interface RevengeMedleyItem {
  stage: StageMeta;
  weaknessScore: number;
  fails: number;
  quizWrongs: number;
  cleared: boolean;
  customParams?: CustomStageParams;
  remixNote: string;
}

export interface RevengeMedleyPlan {
  items: RevengeMedleyItem[];
  hasRecordedWeakness: boolean;
  summaryText: string;
}

function buildModifiedParams(stageId: string, seedOffset: number): { params?: CustomStageParams; note: string } {
  const variant = seedOffset % 3;
  switch (stageId) {
    case 'physics_1': {
      const presets = [
        { wallX: 26, wallH: 15.0, targetX: 52, targetY: 14.0, note: '壁位置 x=26m・高さ 15m へ変更' },
        { wallX: 34, wallH: 17.5, targetX: 56, targetY: 16.5, note: '壁位置 x=34m・高さ 17.5m へ変更' },
        { wallX: 28, wallH: 13.5, targetX: 50, targetY: 18.0, note: '高所ターゲット y=18m へアレンジ' },
      ];
      const p = presets[variant];
      return { params: { wallX: p.wallX, wallH: p.wallH, targetX: p.targetX, targetY: p.targetY }, note: p.note };
    }
    case 'physics_2': {
      const presets = [
        { leftMass: 3.0, leftDist: 4.0, note: '左おもり 3.0kg × 4.0m へ変更' },
        { leftMass: 5.0, leftDist: 2.4, note: '左おもり 5.0kg × 2.4m へ変更' },
        { leftMass: 6.0, leftDist: 2.0, note: '左おもり 6.0kg × 2.0m へ変更' },
      ];
      const p = presets[variant];
      return { params: { leftMass: p.leftMass, leftDist: p.leftDist }, note: p.note };
    }
    case 'physics_8': {
      const presets = [
        { vBat: 14, vLimit: 10, c0: 3, epsR: 2, note: '電源 14V・基本容量 3.0μF へ変更' },
        { vBat: 16, vLimit: 10, c0: 4, epsR: 3, note: '電源 16V・比誘電率 εr=3.0 へ変更' },
        { vBat: 12, vLimit: 9, c0: 6, epsR: 2, note: '耐圧 9V・基本容量 6.0μF へ変更' },
      ];
      const p = presets[variant];
      return { params: { vBat: p.vBat, vLimit: p.vLimit, c0: p.c0, epsR: p.epsR }, note: p.note };
    }
    case 'physics_9': {
      const presets = [
        { r1: 10, r2: 25, r3: 16, note: 'R1=10Ω, R2=25Ω, R3=16Ω (平衡 Rx=40Ω)' },
        { r1: 15, r2: 20, r3: 18, note: 'R1=15Ω, R2=20Ω, R3=18Ω (平衡 Rx=24Ω)' },
        { r1: 10, r2: 15, r3: 24, note: 'R1=10Ω, R2=15Ω, R3=24Ω (平衡 Rx=36Ω)' },
      ];
      const p = presets[variant];
      return { params: { r1: p.r1, r2: p.r2, r3: p.r3 }, note: p.note };
    }
    case 'chem_1': {
      const presets = [
        { hclConc: 0.12, hclVol: 10.0, note: '未知 HCl 濃度 0.12 mol/L へ変更' },
        { hclConc: 0.08, hclVol: 10.0, note: '未知 HCl 濃度 0.08 mol/L へ変更' },
        { hclConc: 0.11, hclVol: 12.0, note: '未知 HCl 12.0 mL・濃度アレンジ出題' },
      ];
      const p = presets[variant];
      return { params: { hclConc: p.hclConc, hclVol: p.hclVol }, note: p.note };
    }
    default:
      return { note: '弱点リベンジ特訓（スピード攻略チャレンジ）' };
  }
}

export function generateRevengeMedley(stats: PlayerStats, runSeed = Date.now()): RevengeMedleyPlan {
  const scored = PLAYABLE_STAGES.map((stage) => {
    const fails = stats.stageFails[stage.id] ?? 0;
    const quizWrongs = stats.stageQuizWrongs[stage.id] ?? 0;
    const cleared = stats.clearedStages.includes(stage.id);
    const weaknessScore = fails * 2 + quizWrongs * 4 + (cleared ? 0 : 1);
    return { stage, fails, quizWrongs, cleared, weaknessScore };
  });

  const hasRecordedWeakness = scored.some((s) => s.fails > 0 || s.quizWrongs > 0);

  let picked: typeof scored;
  if (hasRecordedWeakness) {
    picked = [...scored]
      .sort((a, b) => {
        if (b.weaknessScore !== a.weaknessScore) return b.weaknessScore - a.weaknessScore;
        return (b.fails + b.quizWrongs) - (a.fails + a.quizWrongs);
      })
      .slice(0, 3);
  } else {
    // Balanced high-yield starter medley across Physics & Chemistry with live parameter variations
    const defaultIds = ['physics_1', 'physics_8', 'chem_1'];
    picked = defaultIds
      .map((id) => scored.find((s) => s.stage.id === id))
      .filter((x): x is (typeof scored)[number] => Boolean(x));
  }

  const seedBase = Math.abs(Math.floor(runSeed / 1000)) + stats.revengeClears;
  const items: RevengeMedleyItem[] = picked.map((entry, idx) => {
    const mod = buildModifiedParams(entry.stage.id, seedBase + idx);
    return {
      stage: entry.stage,
      weaknessScore: entry.weaknessScore,
      fails: entry.fails,
      quizWrongs: entry.quizWrongs,
      cleared: entry.cleared,
      customParams: mod.params,
      remixNote: mod.note,
    };
  });

  const summaryText = hasRecordedWeakness
    ? '過去の実験失敗・クイズ誤答データをAI解析し、苦手TOP3単元をパラメータ変更版で自動編成しました！'
    : 'まだ失敗履歴がないため、入試頻出の「斜方投射・コンデンサー・中和滴定」をパラメータ変更版で特訓編成しました！';

  return { items, hasRecordedWeakness, summaryText };
}

export function getStageWeaknessSummary(stats: PlayerStats, stageId: string): string {
  const meta = getStageById(stageId);
  const fails = stats.stageFails[stageId] ?? 0;
  const wrongs = stats.stageQuizWrongs[stageId] ?? 0;
  if (!meta) return '';
  if (fails === 0 && wrongs === 0) return '頻出ピックアップ';
  return `失敗 ${fails}回 ／ 誤答 ${wrongs}回`;
}
