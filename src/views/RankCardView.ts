import {
  PLAYABLE_CHEMISTRY_STAGES,
  PLAYABLE_PHYSICS_STAGES,
  PLAYABLE_STAGES,
} from '../data/curriculum';
import { getAccuracyRate } from '../platform';
import { PlayerStats, RunSummaryData } from '../types';

export type RankLetter = 'S' | 'A' | 'B' | 'C' | 'D' | 'E';

export interface RankInfo {
  letter: RankLetter;
  title: string;
  color: string;
  bg: string;
  points: number;
}

export function computeSubjectRank(clearedCount: number, totalCount: number, accRate: number): RankInfo {
  const clearRatio = totalCount > 0 ? clearedCount / totalCount : 0;
  const points = Math.round(clearRatio * 80 + (accRate / 100) * 20);
  return pointsToRank(points);
}

export function computeOverallRank(stats: PlayerStats): {
  overall: RankInfo;
  physics: RankInfo;
  chemistry: RankInfo;
  physCleared: number;
  chemCleared: number;
} {
  const physCleared = PLAYABLE_PHYSICS_STAGES.filter((s) => stats.clearedStages.includes(s.id)).length;
  const chemCleared = PLAYABLE_CHEMISTRY_STAGES.filter((s) => stats.clearedStages.includes(s.id)).length;
  const acc = getAccuracyRate(stats);

  const physics = computeSubjectRank(physCleared, PLAYABLE_PHYSICS_STAGES.length, acc);
  const chemistry = computeSubjectRank(chemCleared, PLAYABLE_CHEMISTRY_STAGES.length, acc);

  const totalRatio = PLAYABLE_STAGES.length > 0 ? stats.clearedStages.length / PLAYABLE_STAGES.length : 0;
  const sprintBonus = Math.min(15, Math.round(stats.bestSprintScore * 0.15));
  const overallPts = Math.min(100, Math.round(totalRatio * 70 + (acc / 100) * 15 + sprintBonus));
  const overall = pointsToRank(overallPts);

  return { overall, physics, chemistry, physCleared, chemCleared };
}

function pointsToRank(points: number): RankInfo {
  if (points >= 90) {
    return { letter: 'S', title: '難関大突破レベル（LAW MASTER）', color: '#b45309', bg: '#fef3c7', points };
  }
  if (points >= 75) {
    return { letter: 'A', title: '共通テストマスター（国公立二次圏内）', color: '#1d4ed8', bg: '#dbeafe', points };
  }
  if (points >= 55) {
    return { letter: 'B', title: '実戦演習レベル（MARCH・関関同立圏内）', color: '#0f766e', bg: '#ccfbf1', points };
  }
  if (points >= 35) {
    return { letter: 'C', title: '標準法則クリア（基礎完成フェーズ）', color: '#15803d', bg: '#dcfce7', points };
  }
  if (points >= 15) {
    return { letter: 'D', title: '基礎演習中（まずは公式定着！）', color: '#c2410c', bg: '#ffedd5', points };
  }
  return { letter: 'E', title: 'ラボ見習い受験生（これから伸ばせる！）', color: '#475569', bg: '#f1f5f9', points };
}

export function renderRankCardHtml(stats: PlayerStats, summary: RunSummaryData): string {
  const { overall, physics, chemistry, physCleared, chemCleared } = computeOverallRank(stats);
  const acc = getAccuracyRate(stats);
  const physPct = Math.round((physCleared / PLAYABLE_PHYSICS_STAGES.length) * 100);
  const chemPct = Math.round((chemCleared / PLAYABLE_CHEMISTRY_STAGES.length) * 100);

  let runBannerHtml = '';
  if (summary.mode === 'sprint') {
    const score = summary.sprintScore ?? 0;
    const estLevel =
      score >= 90 ? '東大・京大・医学部ペース！' : score >= 75 ? '難関国公立 合格圏！' : score >= 55 ? '平均点突破！あと一歩で上位層' : 'タイム短縮で一気に伸びる！';
    runBannerHtml = `
      <div class="rank-run-banner sprint">
        <div class="rank-run-left">
          <span class="rank-run-tag">⚡ 共通テスト60秒タイムアタック 結果</span>
          <div class="rank-run-big">共通テスト予想スコア <strong>${score}</strong> / 100点</div>
          <div class="rank-run-sub">正解 ${summary.sprintCorrect ?? 0}/${summary.sprintTotal ?? 5}問 ／ スピードボーナス +${summary.sprintSpeedBonus ?? 0}点 ／ 残り ${summary.sprintTimeLeft ?? 0}秒</div>
        </div>
        <div class="rank-run-eval">${estLevel}</div>
      </div>
    `;
  } else if (summary.mode === 'revenge') {
    runBannerHtml = `
      <div class="rank-run-banner revenge">
        <div class="rank-run-left">
          <span class="rank-run-tag">🤖 弱点リベンジAI 特訓メドレー完了！</span>
          <div class="rank-run-big">3ステージ連続リベンジ達成！</div>
          <div class="rank-run-sub">攻略単元：${(summary.revengeStages ?? []).join(' → ')}</div>
        </div>
        <div class="rank-run-eval">弱点克服レベルUP！</div>
      </div>
    `;
  } else if (summary.mode === 'ghost') {
    const won = Boolean(summary.ghostWon);
    runBannerHtml = `
      <div class="rank-run-banner ${won ? 'sprint' : 'revenge'}">
        <div class="rank-run-left">
          <span class="rank-run-tag">👻 ゴーストライバル対戦（${summary.ghostSubject === 'chemistry' ? '化学' : '物理'}3連戦）</span>
          <div class="rank-run-big">${won ? '🏆 ゴースト撃破！WIN！' : '⏱ ゴーストに惜敗…再挑戦しよう！'}</div>
          <div class="rank-run-sub">あなたの記録：${(summary.ghostPlayerSec ?? 0).toFixed(1)}秒 ／ ライバル目標：${(summary.ghostRivalSec ?? 0).toFixed(1)}秒</div>
        </div>
        <div class="rank-run-eval">${won ? '新記録・勝利！' : 'あと少し！'}</div>
      </div>
    `;
  }

  return `
    <div class="rank-page-wrap">
      <div class="rank-share-card" id="rank-share-card">
        <div class="rank-card-header">
          <div>
            <div class="rank-card-eyebrow">LAW BREAKER // サイバー理科ラボ 受験生ライセンス</div>
            <h2 class="rank-card-title">受験生ランク＆戦績カード</h2>
          </div>
          <span class="rank-shot-badge">📸 スクショ・シェア対応</span>
        </div>

        ${runBannerHtml}

        <div class="rank-hero-row">
          <div class="rank-emblem" style="color:${overall.color}; background:${overall.bg}; border-color:${overall.color};">
            <span class="rank-emblem-label">総合ランク</span>
            <span class="rank-emblem-letter">${overall.letter}</span>
          </div>
          <div class="rank-hero-info">
            <div class="rank-hero-title" style="color:${overall.color};">${overall.title}</div>
            <div class="rank-subject-bars">
              <div class="rank-bar-item">
                <div class="rank-bar-head">
                  <span>PHYSICS（物理習熟度）</span>
                  <span class="rank-mini-pill" style="color:${physics.color}; background:${physics.bg};">RANK ${physics.letter}（${physCleared}/${PLAYABLE_PHYSICS_STAGES.length}）</span>
                </div>
                <div class="rank-bar-track"><div class="rank-bar-fill phys" style="width:${physPct}%;"></div></div>
              </div>
              <div class="rank-bar-item">
                <div class="rank-bar-head">
                  <span>CHEMISTRY（化学習熟度）</span>
                  <span class="rank-mini-pill" style="color:${chemistry.color}; background:${chemistry.bg};">RANK ${chemistry.letter}（${chemCleared}/${PLAYABLE_CHEMISTRY_STAGES.length}）</span>
                </div>
                <div class="rank-bar-track"><div class="rank-bar-fill chem" style="width:${chemPct}%;"></div></div>
              </div>
            </div>
          </div>
        </div>

        <div class="rank-metrics-grid">
          <div class="rank-metric">
            <span class="rm-label">図鑑コンプ</span>
            <span class="rm-val">${stats.clearedStages.length} / ${PLAYABLE_STAGES.length}</span>
          </div>
          <div class="rank-metric">
            <span class="rm-label">クイズ正解率</span>
            <span class="rm-val" style="color:#0d9488;">${acc}%</span>
          </div>
          <div class="rank-metric">
            <span class="rm-label">最大コンボ</span>
            <span class="rm-val" style="color:#ea580c;">${stats.maxCombo}</span>
          </div>
          <div class="rank-metric">
            <span class="rm-label">60秒予想ベスト</span>
            <span class="rm-val" style="color:#2563eb;">${stats.bestSprintScore}点</span>
          </div>
        </div>

        <div class="rank-card-footer">
          <span>弱点リベンジ達成：${stats.revengeClears}回 ／ カスタム問題作成：${stats.customCodesCreated}回</span>
          <span>#LAWBREAKER #サイバー理科ラボ</span>
        </div>
      </div>

      <div class="rank-actions-bar">
        <button class="btn-secondary" id="rank-btn-copy">📋 戦績テキストをコピー</button>
        <button class="btn-secondary" id="rank-btn-codex">📖 公式・反応式図鑑を見る</button>
        <button class="btn-primary" id="rank-btn-sprint" style="background:#ea580c;">⚡ もう一度60秒タイムアタック</button>
        <button class="btn-primary" id="rank-btn-title">タイトルポータルへ</button>
      </div>
    </div>
  `;
}

export function buildRankShareText(stats: PlayerStats, summary: RunSummaryData): string {
  const { overall, physics, chemistry, physCleared, chemCleared } = computeOverallRank(stats);
  const acc = getAccuracyRate(stats);
  const sprintPart =
    summary.mode === 'sprint' && summary.sprintScore !== undefined
      ? `共通テスト60秒タイムアタック予想スコア：${summary.sprintScore}/100点！\n`
      : '';
  return (
    `【LAW BREAKER サイバー理科ラボ 受験生戦績カード】\n` +
    sprintPart +
    `総合ランク：${overall.letter}（${overall.title}）\n` +
    `物理：RANK ${physics.letter}（${physCleared}/12） ／ 化学：RANK ${chemistry.letter}（${chemCleared}/9）\n` +
    `クイズ正解率：${acc}% ／ 最大コンボ：${stats.maxCombo} ／ 60秒ベスト：${stats.bestSprintScore}点\n` +
    `#LAWBREAKER #物理 #化学 #大学受験`
  );
}
