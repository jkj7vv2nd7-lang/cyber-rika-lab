/**
 * Step 60: 入試カウントダウン・自動ノルマ（Countdown Planner）
 */

import {
  PLAYABLE_CHEMISTRY_STAGES,
  PLAYABLE_PHYSICS_STAGES,
  PLAYABLE_STAGES,
} from '../data/curriculum';
import { PlayerStats, StageMeta } from '../types';

export interface CountdownPlan {
  examDate: string;
  daysLeft: number;
  remainingTotal: number;
  totalStages: number;
  physPerDay: number;
  chemPerDay: number;
  recommendedPhys: StageMeta;
  recommendedChem: StageMeta;
  paceLabel: string;
}

export function getDefaultExamDate(): string {
  const now = new Date();
  const year = now.getMonth() >= 1 ? now.getFullYear() + 1 : now.getFullYear();
  return `${year}-01-16`;
}

export function computeCountdownPlan(stats: PlayerStats): CountdownPlan {
  const examDate = stats.examDate && /^\d{4}-\d{2}-\d{2}$/.test(stats.examDate)
    ? stats.examDate
    : getDefaultExamDate();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${examDate}T00:00:00`);
  const diffMs = target.getTime() - today.getTime();
  const daysLeft = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  const cleared = new Set(stats.clearedStages);
  const unclearedPhys = PLAYABLE_PHYSICS_STAGES.filter((s) => !cleared.has(s.id));
  const unclearedChem = PLAYABLE_CHEMISTRY_STAGES.filter((s) => !cleared.has(s.id));
  const remainingTotal = unclearedPhys.length + unclearedChem.length;

  const physPerDay =
    unclearedPhys.length === 0 ? 0 : Math.max(1, Math.ceil(unclearedPhys.length / Math.max(1, daysLeft)));
  const chemPerDay =
    unclearedChem.length === 0 ? 0 : Math.max(1, Math.ceil(unclearedChem.length / Math.max(1, daysLeft)));

  const recommendedPhys = unclearedPhys[0] ?? PLAYABLE_PHYSICS_STAGES[0];
  const recommendedChem = unclearedChem[0] ?? PLAYABLE_CHEMISTRY_STAGES[0];

  let paceLabel = '';
  if (remainingTotal === 0) {
    paceLabel = '🎉 全21ステージ制覇済み！融合ボス＆過去問スプリントで総仕上げ！';
  } else {
    paceLabel = `今日の自動ノルマ：物理 ${Math.max(1, physPerDay)}面・化学 ${Math.max(1, chemPerDay)}面（残り${remainingTotal}面を本番までに完全網羅）`;
  }

  return {
    examDate,
    daysLeft,
    remainingTotal,
    totalStages: PLAYABLE_STAGES.length,
    physPerDay,
    chemPerDay,
    recommendedPhys,
    recommendedChem,
    paceLabel,
  };
}

export function renderCountdownPlannerHtml(stats: PlayerStats): string {
  const plan = computeCountdownPlan(stats);
  return `
    <section class="countdown-card" id="countdown-planner">
      <div class="countdown-left">
        <div class="countdown-head-row">
          <span class="countdown-badge">📅 入試まであと <b>${plan.daysLeft}</b> 日</span>
          <label class="countdown-date-label">
            入試日:
            <input type="date" id="input-exam-date" class="countdown-date-input" value="${plan.examDate}" />
          </label>
        </div>
        <div class="countdown-quota">${plan.paceLabel}</div>
      </div>
      <div class="countdown-actions">
        <button class="btn-secondary" id="btn-plan-phys" style="font-size:11.5px; padding:5px 10px; border-color:var(--phys-primary); color:var(--phys-dark);">
          ▶ 今日の物理1面：${plan.recommendedPhys.title}
        </button>
        <button class="btn-secondary" id="btn-plan-chem" style="font-size:11.5px; padding:5px 10px; border-color:var(--chem-primary); color:var(--chem-dark);">
          ▶ 今日の化学1面：${plan.recommendedChem.title}
        </button>
      </div>
    </section>
  `;
}
