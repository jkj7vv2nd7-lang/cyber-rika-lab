import { PlayerStats } from '../types';

export interface TrophyDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  category: 'physics' | 'chemistry' | 'modes' | 'study';
  check: (s: PlayerStats) => boolean;
}

const MECHANICS_IDS = ['physics_1', 'physics_2', 'physics_3', 'physics_4'];
const ALL_PHYS_IDS = Array.from({ length: 12 }, (_, i) => `physics_${i + 1}`);
const ALL_CHEM_IDS = Array.from({ length: 9 }, (_, i) => `chem_${i + 1}`);

export const TROPHY_DEFS: TrophyDef[] = [
  {
    id: 'first_clear',
    icon: '🧪',
    title: 'ラボ初突破',
    desc: 'いずれかのステージを初めてクリアする',
    category: 'study',
    check: (s) => s.clearedStages.length >= 1,
  },
  {
    id: 'mechanics_nomiss',
    icon: '🚀',
    title: 'ノーミス力学制覇',
    desc: '力学4ステージ(P1〜P4)をすべてクリア（力学クイズ誤答0回）',
    category: 'physics',
    check: (s) =>
      MECHANICS_IDS.every((id) => s.clearedStages.includes(id)) &&
      MECHANICS_IDS.every((id) => (s.stageQuizWrongs[id] ?? 0) === 0),
  },
  {
    id: 'physics_half',
    icon: '⚡',
    title: '物理エキスパート',
    desc: '物理ステージを6つ以上クリアする',
    category: 'physics',
    check: (s) => ALL_PHYS_IDS.filter((id) => s.clearedStages.includes(id)).length >= 6,
  },
  {
    id: 'physics_all',
    icon: '🌌',
    title: '物理全12法則制覇',
    desc: '物理ルート全12ステージを完全クリア',
    category: 'physics',
    check: (s) => ALL_PHYS_IDS.every((id) => s.clearedStages.includes(id)),
  },
  {
    id: 'chem_metal_perfect',
    icon: '🔬',
    title: '系統分離パーフェクト',
    desc: '化学Stage 5「金属イオン系統分離」をノーミスでクリア',
    category: 'chemistry',
    check: (s) =>
      s.clearedStages.includes('chem_5') &&
      (s.stageFails['chem_5'] ?? 0) === 0 &&
      (s.stageQuizWrongs['chem_5'] ?? 0) === 0,
  },
  {
    id: 'chem_all',
    icon: '⚗️',
    title: '化学全9実験制覇',
    desc: '化学ルート全9ステージを完全クリア',
    category: 'chemistry',
    check: (s) => ALL_CHEM_IDS.every((id) => s.clearedStages.includes(id)),
  },
  {
    id: 'all_stages',
    icon: '👑',
    title: 'LAW BREAKER 完全制覇',
    desc: '物理・化学の全21ステージを制覇する',
    category: 'study',
    check: (s) => s.clearedStages.length >= 21,
  },
  {
    id: 'combo_5',
    icon: '🔥',
    title: '5連続パーフェクト',
    desc: '最大コンボ5を達成する',
    category: 'study',
    check: (s) => s.maxCombo >= 5,
  },
  {
    id: 'proof_master',
    icon: '📝',
    title: '記述ロジックの達人',
    desc: '二次試験・記述ステップビルドを2問以上クリア',
    category: 'modes',
    check: (s) => s.proofClears >= 2,
  },
  {
    id: 'dimension_pro',
    icon: '📐',
    title: '次元解析ハンター',
    desc: '単位・次元解析チェックで60点以上を獲得',
    category: 'modes',
    check: (s) => s.dimBestScore >= 60,
  },
  {
    id: 'sigfig_master',
    icon: '🔢',
    title: '有効数字マスター',
    desc: '有効数字・近似計算ラッシュで80点以上を獲得',
    category: 'modes',
    check: (s) => s.sigFigBestScore >= 80,
  },
  {
    id: 'slowmo_eye',
    icon: '🎞️',
    title: '0.25x 瞬間の観測者',
    desc: 'スローモーション観察リプレイで瞬間タップボーナスを獲得',
    category: 'physics',
    check: (s) => s.slowMoBonuses >= 1,
  },
  {
    id: 'isomer_3d',
    icon: '🧬',
    title: '3D立体異性体マスター',
    desc: '化学Stage 7の3D分子＆立体異性体パズルをクリア',
    category: 'chemistry',
    check: (s) => s.isomerSolved >= 1,
  },
  {
    id: 'diprotic_master',
    icon: '📈',
    title: '2段階滴定マスター',
    desc: '化学Stage 1の2段階中和（Na₂CO₃ + HCl）を完全攻略',
    category: 'chemistry',
    check: (s) => s.diproticSolved >= 1,
  },
  {
    id: 'nuclear_chain',
    icon: '☢️',
    title: '核崩壊チェーン制覇',
    desc: '物理Stage 12の原子核崩壊チェーンパズルを達成',
    category: 'physics',
    check: (s) => s.decayComboSolved >= 1,
  },
  {
    id: 'dialogue_hunter',
    icon: '💬',
    title: '共通テスト誤り指摘プロ',
    desc: '会話文・誤り指摘モードを2問以上クリア',
    category: 'modes',
    check: (s) => s.dialogueClears >= 2,
  },
  {
    id: 'lab_safety',
    icon: '🥽',
    title: '安全実験マイスター',
    desc: '実験器具・安全操作チェックを突破して実験室へ入る',
    category: 'chemistry',
    check: (s) => s.safetyPasses >= 1,
  },
  {
    id: 'ghost_winner',
    icon: '👻',
    title: 'ゴーストライバル撃破',
    desc: 'ゴーストライバル対戦でライバルに勝利する',
    category: 'modes',
    check: (s) => s.ghostWins >= 1,
  },
  {
    id: 'pomodoro_focus',
    icon: '🍅',
    title: '集中ポモドーロ達成',
    desc: 'ポモドーロ集中タイマーを1セッション完了する',
    category: 'study',
    check: (s) => s.pomodoroSessions >= 1,
  },
  {
    id: 'login_streak_10',
    icon: '📅',
    title: '10日連続ログイン',
    desc: '朝練デイリーチャレンジを10日連続達成する',
    category: 'study',
    check: (s) => s.dailyStreak >= 10,
  },
  {
    id: 'fusion_master',
    icon: '🏅',
    title: '物理×化学 融合マスターバッジ',
    desc: '物理×化学 融合ボス戦（気体分子運動論×実在気体・光電効果×電子配置）を両方制覇する',
    category: 'modes',
    check: (s) =>
      s.fusionBossCleared.includes('fusion_gas') && s.fusionBossCleared.includes('fusion_photo'),
  },
  {
    id: 'estimation_pro',
    icon: '⚡',
    title: '概算スピードマスター',
    desc: '桁数・概算トレーニング（10秒概算）で80pt以上を獲得する',
    category: 'modes',
    check: (s) => s.estimationBestScore >= 80,
  },
  {
    id: 'quote_collector',
    icon: '🎴',
    title: '科学者名言コレクター',
    desc: '合格おみくじ＆科学者名言ガチャで名言カードを3枚以上収集する',
    category: 'study',
    check: (s) => s.unlockedQuotes.length >= 3,
  },
];

export function evaluateNewTrophies(stats: PlayerStats): TrophyDef[] {
  const existing = new Set(stats.unlockedTrophies);
  const newlyUnlocked: TrophyDef[] = [];
  for (const t of TROPHY_DEFS) {
    if (!existing.has(t.id) && t.check(stats)) {
      stats.unlockedTrophies.push(t.id);
      newlyUnlocked.push(t);
    }
  }
  return newlyUnlocked;
}
