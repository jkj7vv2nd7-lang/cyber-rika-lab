import { TROPHY_DEFS } from '../data/achievements';
import { PlayerStats, SubjectId } from '../types';

export function buildMistakeNotebookText(stats: PlayerStats): string {
  if (stats.mistakes.length === 0) {
    return '【LAW BREAKER 自動ミスノート】現在記録されているミスはありません！';
  }
  const lines = [
    `【LAW BREAKER 自動ミスノート】（全${stats.mistakes.length}件）`,
    ...stats.mistakes.map((m, i) => {
      const sub = m.subject === 'physics' ? '物理' : '化学';
      const kind = m.kind === 'quiz' ? 'クイズ' : '実験';
      return `${i + 1}. [${sub}/${kind}] ${m.stageTitle} — ${m.summary}`;
    }),
  ];
  return lines.join('\n');
}

export function renderMistakeNotebookBodyHtml(
  stats: PlayerStats,
  filter: 'all' | SubjectId
): string {
  const list =
    filter === 'all'
      ? stats.mistakes
      : stats.mistakes.filter((m) => m.subject === filter);

  const itemsHtml =
    list.length === 0
      ? `<div class="mini-game-card" style="text-align:center;">
           <p style="font-size:14px; font-weight:700; color:var(--ink-muted);">
             まだミス記録がありません！実験やクイズで間違えると、1行解説つきで自動的にここに蓄積されます。
           </p>
         </div>`
      : `<div class="mistake-list">
           ${list
             .map((m) => {
               const isPhys = m.subject === 'physics';
               const dt = new Date(m.timestamp);
               const timeStr = `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
               return `
                 <article class="mistake-item" style="border-left-color:${isPhys ? '#2563eb' : '#0d9488'};">
                   <div class="proof-top-bar">
                     <div class="btn-row">
                       <span class="stage-code" style="background:${isPhys ? '#1d4ed8' : '#0f766e'};">${isPhys ? '物理' : '化学'}・${m.kind === 'quiz' ? 'クイズ誤答' : '実験ミス'}</span>
                       <strong style="font-size:13.5px;">${m.stageTitle}</strong>
                     </div>
                     <div class="btn-row">
                       <span style="font-size:11px; color:var(--ink-muted); font-weight:700;">${timeStr}</span>
                       <button class="btn-secondary" data-del-mistake="${m.id}" style="font-size:11px; padding:2px 8px;">済・削除</button>
                     </div>
                   </div>
                   <div style="font-size:12.5px; font-weight:700; color:var(--ink-mid); line-height:1.45;">
                     💡 ${m.summary}
                   </div>
                 </article>
               `;
             })
             .join('')}
         </div>`;

  return `
    <div class="proof-layout">
      <div class="proof-top-bar">
        <div class="area-tabs" id="mistake-tabs">
          <button class="area-tab ${filter === 'all' ? 'active phys' : ''}" data-mfilter="all">すべて (${stats.mistakes.length})</button>
          <button class="area-tab ${filter === 'physics' ? 'active phys' : ''}" data-mfilter="physics">物理</button>
          <button class="area-tab ${filter === 'chemistry' ? 'active chem' : ''}" data-mfilter="chemistry">化学</button>
        </div>
        <div class="btn-row">
          <button class="btn-primary" id="btn-copy-mistakes">📋 ノートをコピー</button>
          <button class="btn-danger" id="btn-clear-mistakes">全消去</button>
        </div>
      </div>
      ${itemsHtml}
    </div>
  `;
}

export function renderAchievementsBodyHtml(stats: PlayerStats): string {
  const unlocked = new Set(stats.unlockedTrophies);
  const count = TROPHY_DEFS.filter((t) => unlocked.has(t.id)).length;

  const cardsHtml = TROPHY_DEFS.map((t) => {
    const isOpen = unlocked.has(t.id);
    return `
      <article class="trophy-card ${isOpen ? 'unlocked' : 'locked'}">
        <div class="proof-top-bar">
          <span style="font-size:24px;">${t.icon}</span>
          <span class="stage-badge ${isOpen ? 'clear' : 'soon'}">${isOpen ? 'UNLOCKED ✓' : '🔒 未獲得'}</span>
        </div>
        <strong style="font-size:14px;">${t.title}</strong>
        <p style="font-size:12px; color:var(--ink-muted); font-weight:700; line-height:1.4;">${t.desc}</p>
      </article>
    `;
  }).join('');

  return `
    <div class="proof-layout">
      <div class="proof-top-bar">
        <span class="stat-chip">獲得トロフィー <b>${count} / ${TROPHY_DEFS.length}</b></span>
        <span class="stat-chip acc">達成率 <b>${Math.round((count / TROPHY_DEFS.length) * 100)}%</b></span>
      </div>
      <div class="trophy-grid">${cardsHtml}</div>
    </div>
  `;
}

export function renderGhostDuelLobbyHtml(stats: PlayerStats): string {
  const physPb = stats.ghostBestTimeSec.physics
    ? `${stats.ghostBestTimeSec.physics.toFixed(1)} 秒`
    : '未記録（AI基準 75.0秒）';
  const chemPb = stats.ghostBestTimeSec.chemistry
    ? `${stats.ghostBestTimeSec.chemistry.toFixed(1)} 秒`
    : '未記録（AI基準 80.0秒）';

  return `
    <div class="proof-layout">
      <section class="proof-problem-box" style="border-color:#dc2626;">
        <div class="proof-meta-row">
          <span class="pill-badge" style="background:#dc2626;">GHOST DUEL MODE</span>
          <span class="stat-chip">通算勝利 <b>${stats.ghostWins} 勝</b></span>
        </div>
        <h3>👻 ゴーストライバル対戦（3ステージ連続タイムアタック）</h3>
        <p>画面上部のリアルタイム進行バーで「AI偏差値68ゴースト（または自己ベストゴースト）」と並走しながら、物理または化学の3ステージ連続クリアを目指せ！</p>
      </section>

      <div class="route-grid">
        <div class="route-card physics" id="ghost-start-phys" role="button" tabindex="0">
          <span class="route-progress-tag">自己ベスト：${physPb}</span>
          <h2>物理 3連戦ガントレット</h2>
          <div class="route-areas">P1 斜方投射 → P3 運動量衝突 → P6 波の干渉</div>
          <button class="route-cta" type="button">👻 物理ゴーストに挑戦</button>
        </div>

        <div class="route-card chemistry" id="ghost-start-chem" role="button" tabindex="0">
          <span class="route-progress-tag">自己ベスト：${chemPb}</span>
          <h2>化学 3連戦ガントレット</h2>
          <div class="route-areas">C1 中和滴定 → C3 エンタルピーΔH → C7 有機クラフト</div>
          <button class="route-cta" type="button">👻 化学ゴーストに挑戦</button>
        </div>
      </div>
    </div>
  `;
}
