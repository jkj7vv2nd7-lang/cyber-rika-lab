import { PLAYABLE_CHEMISTRY_STAGES, PLAYABLE_PHYSICS_STAGES } from '../data/curriculum';
import { getLocalDateKey } from '../platform';
import { PlayerStats, StageMeta } from '../types';

export interface DailyChallengePair {
  dateKey: string;
  physics: StageMeta;
  chemistry: StageMeta;
}

function hashDateStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getTodayDailyChallenge(dateKey = getLocalDateKey()): DailyChallengePair {
  const h = hashDateStr(dateKey);
  const phys = PLAYABLE_PHYSICS_STAGES[h % PLAYABLE_PHYSICS_STAGES.length];
  const chem = PLAYABLE_CHEMISTRY_STAGES[Math.floor(h / 7) % PLAYABLE_CHEMISTRY_STAGES.length];
  return { dateKey, physics: phys, chemistry: chem };
}

export function markDailyStageCompleted(stats: PlayerStats, stageId: string): boolean {
  const today = getLocalDateKey();
  const pair = getTodayDailyChallenge(today);
  if (stats.dailyToday.date !== today) {
    stats.dailyToday = { date: today, physics: false, chemistry: false };
  }

  let updated = false;
  if (pair.physics.id === stageId && !stats.dailyToday.physics) {
    stats.dailyToday.physics = true;
    updated = true;
  }
  if (pair.chemistry.id === stageId && !stats.dailyToday.chemistry) {
    stats.dailyToday.chemistry = true;
    updated = true;
  }

  if (updated && stats.dailyToday.physics && stats.dailyToday.chemistry) {
    if (!stats.dailyDates.includes(today)) {
      stats.dailyDates.push(today);
      stats.dailyDates.sort();
      stats.dailyStreak = computeStreak(stats.dailyDates, today);
    }
  }
  return updated;
}

function computeStreak(sortedDates: string[], todayKey: string): number {
  const set = new Set(sortedDates);
  let streak = 0;
  const cursor = new Date(`${todayKey}T00:00:00`);
  while (true) {
    const k = getLocalDateKey(cursor);
    if (!set.has(k)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function renderStreakCalendarHtml(stats: PlayerStats): string {
  const set = new Set(stats.dailyDates);
  const today = new Date();
  const cells: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateKey(d);
    const done = set.has(key);
    const isToday = i === 0;
    cells.push(
      `<div class="streak-day ${done ? 'done' : ''} ${isToday ? 'today' : ''}" title="${key}">
        <span>${d.getDate()}</span>
      </div>`
    );
  }
  return `<div class="streak-calendar">${cells.join('')}</div>`;
}

// Step 53: Pomodoro Break Science Columns
export interface ScienceColumn {
  title: string;
  linkTag: string;
  body: string;
}

export const SCIENCE_COLUMNS: ScienceColumn[] = [
  {
    title: 'MRI（磁気共鳴画像装置）と超伝導コイル',
    linkTag: '物理：電磁気 × 原子',
    body: '病院のMRIでは、液体ヘリウムで冷やした超伝導コイルに大電流を流し、数テスラもの強力な一様磁場を作っています。体内の水素原子核（陽子）のスピン共鳴を利用し、X線被ばくゼロで鮮明な断層画像を描き出します。',
  },
  {
    title: 'スマホのリチウムイオン電池と酸化還元',
    linkTag: '化学：酸化還元 × 電池',
    body: '充電池の王様・リチウムイオン電池は、イオン化傾向が極めて大きいリチウム（Li）の性質を活かして約3.7Vの高電圧を実現。充電と放電で Li⁺ が正極と負極の層の間を行き来（インターカレーション）しています。',
  },
  {
    title: 'GPS衛星の円軌道と万有引力',
    linkTag: '物理：万有引力 × 円運動',
    body: '高度約2万kmを周回するGPS衛星は、万有引力を向心力として秒速約3.9kmで円運動しています。さらに正確な測位のため、特殊・一般相対性理論による時間のズレ（1日約38マイクロ秒）まで補正しています！',
  },
  {
    title: '自動車の三元触媒と活性化エネルギー',
    linkTag: '化学：反応速度 × 触媒',
    body: '車のマフラー内部には白金（Pt）・ロジウム（Rh）などの触媒が蜂の巣状に配置され、有害な CO・NOx・炭化水素を瞬時に無害な CO₂・N₂・H₂O へ変換しています。触媒は自身は変化せず活性化エネルギーを下げる名脇役です。',
  },
  {
    title: '光ファイバー通信と全反射の法則',
    linkTag: '物理：波動 × 光の屈折',
    body: '海底ケーブルで世界を結ぶ光ファイバーは、屈折率の高いコアを屈折率の低いクラッドで包み、臨界角以上の角度で光を入射させることで「全反射」を繰り返させ、減衰を抑えて毎秒テラビット級のデータを運んでいます。',
  },
];
