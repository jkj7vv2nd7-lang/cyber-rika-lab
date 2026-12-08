import { audio } from './audio';
import { TROPHY_DEFS, evaluateNewTrophies } from './data/achievements';
import { CODEX_ENTRIES } from './data/codex';
import {
  CHEMISTRY_AREAS,
  PHYSICS_AREAS,
  PLAYABLE_CHEMISTRY_STAGES,
  PLAYABLE_PHYSICS_STAGES,
  PLAYABLE_STAGES,
  STAGES,
  getStageById,
} from './data/curriculum';
import { MNEMONIC_CARDS } from './data/mnemonics';
import { pickQuizForStage } from './data/quizPool';
import {
  SCIENCE_COLUMNS,
  getTodayDailyChallenge,
  markDailyStageCompleted,
  renderStreakCalendarHtml,
} from './modes/DailyWarmup';
import { DialogueBugHunterController } from './modes/DialogueBugHunterMode';
import { DimensionValidatorController } from './modes/DimensionValidatorMode';
import { GhostDuelRun, createGhostDuelRun } from './modes/GhostDuel';
import { CHEM_BOSS_STAGE_IDS, getSafetyQuestionForStage } from './modes/LabSafetyGate';
import { ProofBuilderController } from './modes/ProofBuilderMode';
import { RevengeMedleyPlan, generateRevengeMedley } from './modes/RevengeMode';
import { SigFigRushController } from './modes/SigFigRushMode';
import {
  createFreshStats,
  exportSaveDataCode,
  exportSaveDataJson,
  getAccuracyRate,
  importSaveDataText,
  loadStats,
  registerAutoSave,
  saveStats,
} from './platform';
import { Stage1Projectile } from './stages/Stage1Projectile';
import { Stage2Moment } from './stages/Stage2Moment';
import { Stage3Momentum } from './stages/Stage3Momentum';
import { Stage4OrbitSHM } from './stages/Stage4OrbitSHM';
import { Stage5Thermo } from './stages/Stage5Thermo';
import { Stage6WaveInterference } from './stages/Stage6WaveInterference';
import { Stage7OpticsYoung } from './stages/Stage7OpticsYoung';
import { Stage8Capacitor } from './stages/Stage8Capacitor';
import { Stage9DCKirchhoff } from './stages/Stage9DCKirchhoff';
import { Stage10LorentzInduction } from './stages/Stage10LorentzInduction';
import { Stage11ACRLC } from './stages/Stage11ACRLC';
import { Stage12Atomic } from './stages/Stage12Atomic';
import { StageChem1Titration } from './stages/StageChem1Titration';
import { StageChem2Crystal } from './stages/StageChem2Crystal';
import { StageChem3Enthalpy } from './stages/StageChem3Enthalpy';
import { StageChem4EquilibriumElectro } from './stages/StageChem4EquilibriumElectro';
import { StageChem5MetalIons } from './stages/StageChem5MetalIons';
import { StageChem6GasLab } from './stages/StageChem6GasLab';
import { StageChem7OrganicCraft } from './stages/StageChem7OrganicCraft';
import { StageChem8AromaticSep } from './stages/StageChem8AromaticSep';
import { StageChem9Polymer } from './stages/StageChem9Polymer';
import { GraphExamMode } from './stages/GraphExamMode';
import { ExamSprintMode } from './stages/ExamSprintMode';
import { PhysicsStage } from './stages/StageBase';
import {
  CustomStageParams,
  DifficultyTier,
  PlayableStageId,
  PlayerStats,
  QuizQuestion,
  RunSummaryData,
  ScreenId,
  StageMeta,
  SubjectId,
} from './types';
import {
  buildRankShareText,
  computeOverallRank,
  renderRankCardHtml,
} from './views/RankCardView';
import {
  CUSTOM_STAGE_SCHEMAS,
  OFFICIAL_SAMPLE_CHALLENGES,
  decodeChallengeCode,
  encodeChallengeCode,
  getDefaultParamsForStage,
  isStageUnlockedForCustom,
} from './views/CustomLabView';
import {
  buildMistakeNotebookText,
  renderAchievementsBodyHtml,
  renderGhostDuelLobbyHtml,
  renderMistakeNotebookBodyHtml,
} from './views/SecondaryScreens';

import { renderConstantsDrawerHtml } from './data/constantsSheet';
import { diagnoseMarkSheetMistake, getMarkSheetForStage } from './data/markSheetData';
import { SCIENTIST_QUOTES, drawDailyOmikuji } from './data/scientistQuotes';
import { computeCountdownPlan, renderCountdownPlannerHtml } from './modes/CountdownPlanner';
import { EstimationRushController } from './modes/EstimationRushMode';
import { FUSION_BOSSES, FusionBossId, FusionBossStage } from './modes/FusionBossMode';
import { isSpeechSupported, speakJapanese, stopSpeaking } from './utils/voiceTutor';
import { getLocalDateKey } from './platform';

const ENERGETIC_SCREENS = new Set<string>([
  'exam_sprint',
  'dimension_validator',
  'sigfig_rush',
  'estimation_rush',
  'fusion_boss',
  'ghost_duel',
  'stage_physics_12',
  'stage_chem_1',
  'stage_chem_5',
  'stage_chem_7',
  'stage_chem_9',
]);

class LawBreakerApp {
  private root: HTMLElement;
  private stats: PlayerStats = createFreshStats();
  private screen: ScreenId = 'title';
  private selectedAreaFilter = 'all';
  private codexFilter: 'all' | 'physics' | 'chemistry' | 'mnemonics' | 'quotes' = 'all';
  private mistakeFilter: 'all' | SubjectId = 'all';

  private activeRevengePlan: RevengeMedleyPlan | null = null;
  private revengeStepIndex = 0;
  private activeGhostRun: GhostDuelRun | null = null;
  private activeCustomRun: { stageId: PlayableStageId; params: CustomStageParams; label: string } | null = null;
  private lastRunSummary: RunSummaryData = { mode: 'overview' };
  private customLabStageId: PlayableStageId = 'physics_1';
  private customLabParams: CustomStageParams = getDefaultParamsForStage('physics_1');

  private activeStage: PhysicsStage | null = null;
  private activeStageMeta: StageMeta | null = null;
  private activeDimCtrl: DimensionValidatorController | null = null;
  private activeEstCtrl: EstimationRushController | null = null;
  private activeFusionBossId: FusionBossId = 'fusion_gas';
  private constantsDrawerOpen = false;
  private examHallSecondsLeft = 300;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private toastEl: HTMLElement | null = null;
  private toastTimer: number | null = null;

  private modalEl: HTMLElement | null = null;
  private quizOpen = false;

  private stagePlayCounts: Record<string, number> = {};
  private safetyPassedSession = new Set<string>();

  // Step 53: Pomodoro timer (25m focus / 5m break)
  private pomoRunning = false;
  private pomoPhase: 'focus' | 'break' = 'focus';
  private pomoSecondsLeft = 25 * 60;

  private rafId: number | null = null;
  private lastTime = 0;
  private paused = false;

  constructor(root: HTMLElement) {
    this.root = root;
    this.setupGlobalHandle();
    this.init();
  }

  private applyAccessibilityTheme(): void {
    document.documentElement.dataset.theme = this.stats.nightMode ? 'dark' : 'light';
    document.documentElement.dataset.colorSafe = this.stats.colorSafeMode ? 'true' : 'false';
    document.documentElement.dataset.oneHanded = this.stats.oneHandedMode ? 'true' : 'false';
  }

  private normalizeQueryStageId(raw: string): string {
    const trimmed = raw.trim().toLowerCase();
    // Normalize e.g. chem_05 -> chem_5, physics_01 -> physics_1
    return trimmed.replace(/^(chem|physics)_0+(\d+)$/, '$1_$2');
  }

  private buildChallengeUrl(meta: StageMeta, qIndex?: 1 | 2): string {
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set('subject', meta.subject);
    params.set('stage', meta.id);
    if (qIndex) params.set('q', String(qIndex));
    return `${base}?${params.toString()}`;
  }

  private shareChallengeUrl(meta: StageMeta, qIndex?: 1 | 2): void {
    audio.playClick();
    const url = this.buildChallengeUrl(meta, qIndex);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    const queryShort = url.includes('?') ? url.slice(url.indexOf('?')) : url;
    this.showToast(`🔗 友達への挑戦状URLをコピーしました！（${queryShort}）`, 'success', 2600);
  }

  private applyChallengeUrlParams(): boolean {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawStage = params.get('stage');
      if (!rawStage) return false;
      const stageId = this.normalizeQueryStageId(rawStage);
      const meta = getStageById(stageId);
      if (!meta || !meta.screenId) return false;

      const qParam = params.get('q');
      this.navigate(meta.screenId);
      if (qParam === '1' || qParam === '2') {
        const poolIdx: 1 | 2 = qParam === '2' ? 2 : 1;
        const picked = pickQuizForStage(meta, poolIdx === 2 ? 'med' : 'kyotsu', poolIdx === 2 ? 1 : 0);
        if (picked) {
          this.openQuizModal(meta, picked.quiz, false, poolIdx);
        }
      } else {
        this.showToast(`🔗 挑戦状リンクから「${meta.title}」へジャンプしました！`, 'info', 2600);
      }
      return true;
    } catch {
      return false;
    }
  }

  private persistAndCheckTrophies(): void {
    const newly = evaluateNewTrophies(this.stats);
    saveStats(this.stats);
    if (newly.length > 0) {
      this.showToast(`🏆 実績解除：「${newly[0].icon} ${newly[0].title}」！`, 'success', 2800);
    }
  }

  private recordMistake(
    stageId: string,
    stageTitle: string,
    subject: SubjectId,
    kind: 'gimmick' | 'quiz',
    summary: string
  ): void {
    const clean = summary.trim();
    if (!clean) return;
    // Avoid duplicate consecutive identical entries
    if (this.stats.mistakes[0]?.summary === clean && this.stats.mistakes[0]?.stageId === stageId) {
      return;
    }
    this.stats.mistakes.unshift({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      stageId,
      stageTitle,
      subject,
      kind,
      summary: clean.slice(0, 220),
      timestamp: Date.now(),
    });
    if (this.stats.mistakes.length > 80) {
      this.stats.mistakes.length = 80;
    }
    saveStats(this.stats);
  }

  private async init(): Promise<void> {
    this.applyAccessibilityTheme();
    this.render();
    this.startLoop();

    // 1-second timer for Pomodoro, Ghost Duel, and Exam Hall Mode
    window.setInterval(() => {
      if (this.pomoRunning) {
        this.pomoSecondsLeft = Math.max(0, this.pomoSecondsLeft - 1);
        this.updatePomoChipText();
        if (this.pomoSecondsLeft === 0) {
          this.handlePomodoroPhaseComplete();
        }
      }
      if (this.activeGhostRun && this.screen.startsWith('stage_')) {
        this.updateGhostBar();
      }
      if (
        this.stats.examHallMode &&
        !this.paused &&
        (this.screen.startsWith('stage_') || this.screen === 'fusion_boss')
      ) {
        this.examHallSecondsLeft = Math.max(0, this.examHallSecondsLeft - 1);
        this.updateExamHallBar();
      }
    }, 1000);

    const loaded = await loadStats();
    this.stats = loaded;
    this.applyAccessibilityTheme();
    audio.configure({
      bgmEnabled: this.stats.bgmEnabled,
      sfxEnabled: this.stats.sfxEnabled,
      bgmVolume: this.stats.bgmVolume,
      sfxVolume: this.stats.sfxVolume,
    });
    registerAutoSave(() => this.stats);

    const jumpedViaUrl = this.applyChallengeUrlParams();
    if (!jumpedViaUrl) {
      if (this.screen === 'title' || this.screen.startsWith('map_')) {
        this.render();
      } else {
        this.refreshStatsHud();
      }
    }

    const unlockOnce = () => {
      audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);
    window.addEventListener('resize', () => this.resizeCanvas());
  }

  private formatPomoTime(): string {
    const m = String(Math.floor(this.pomoSecondsLeft / 60)).padStart(2, '0');
    const s = String(this.pomoSecondsLeft % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  private updatePomoChipText(): void {
    const chip = this.root.querySelector<HTMLButtonElement>('#btn-pomo-widget');
    if (!chip) return;
    const icon = this.pomoPhase === 'focus' ? '🍅' : '☕';
    const state = this.pomoRunning ? '⏸' : '▶';
    chip.textContent = `${icon} ${this.formatPomoTime()} ${state}`;
    chip.classList.toggle('break', this.pomoPhase === 'break');
  }

  private handlePomodoroPhaseComplete(): void {
    this.pomoRunning = false;
    if (this.pomoPhase === 'focus') {
      this.stats.pomodoroSessions += 1;
      this.persistAndCheckTrophies();
      this.pomoPhase = 'break';
      this.pomoSecondsLeft = 5 * 60;
      this.paused = true;
      audio.playStageClear();
      this.openScienceColumnModal();
    } else {
      this.pomoPhase = 'focus';
      this.pomoSecondsLeft = 25 * 60;
      audio.playClick();
      this.showToast('🍅 休憩終了！次の25分集中セッションを始めよう！', 'info', 2500);
    }
    this.updatePomoChipText();
  }

  private openScienceColumnModal(): void {
    this.closeModal();
    const col = SCIENCE_COLUMNS[this.stats.pomodoroSessions % SCIENCE_COLUMNS.length];
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h2>☕ 25分集中おつかれさま！息抜き科学コラム</h2>
          <span class="quiz-tag" style="background:#16a34a;">5分休憩</span>
        </div>
        <div style="font-size:12px; font-weight:700; color:var(--phys-primary);">${col.linkTag}</div>
        <h3 style="font-size:17px;">${col.title}</h3>
        <p style="font-size:13.5px; line-height:1.65; color:var(--ink-mid); font-weight:700;">${col.body}</p>
        <div class="modal-actions">
          <button class="btn-secondary" id="pomo-start-break">☕ 5分休憩タイマー開始</button>
          <button class="btn-primary" id="pomo-resume">閉じる（学習再開）</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    this.modalEl = backdrop;
    const resume = (startBreak: boolean) => {
      audio.playClick();
      this.closeModal();
      this.paused = false;
      this.lastTime = performance.now();
      if (startBreak) {
        this.pomoRunning = true;
        this.updatePomoChipText();
      }
    };
    backdrop.querySelector('#pomo-start-break')?.addEventListener('click', () => resume(true));
    backdrop.querySelector('#pomo-resume')?.addEventListener('click', () => resume(false));
  }

  private setupGlobalHandle(): void {
    const app = this;
    window.game = {
      get state() {
        return {
          screen: app.screen === 'title' ? 'title' : 'playing',
          routeScreen: app.screen,
          score: app.stats.clearedStages.length * 100 + app.stats.comboStreak * 20,
          lives: 3,
          player: {
            clearedCount: app.stats.clearedStages.length,
            combo: app.stats.comboStreak,
            accuracy: getAccuracyRate(app.stats),
          },
          activeStage: app.activeStageMeta?.id ?? null,
          quizOpen: app.quizOpen,
          stageDebug: app.activeStage?.getDebugState() ?? {},
          difficultyTier: app.stats.difficultyTier,
          nightMode: app.stats.nightMode,
          colorSafeMode: app.stats.colorSafeMode,
          oneHandedMode: app.stats.oneHandedMode,
          examHallMode: app.stats.examHallMode,
          voiceTutorEnabled: app.stats.voiceTutorEnabled,
          markSheetMode: app.stats.markSheetMode,
          trophyCount: app.stats.unlockedTrophies.length,
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.activeStage?.update(dt);
        }
        app.drawActiveCanvas();
      },
      pause() {
        app.paused = true;
      },
      resume() {
        app.paused = false;
        app.lastTime = performance.now();
      },
      openScreen(screen: ScreenId) {
        app.navigate(screen);
      },
    };
  }

  private renderExamHallBarHtml(): string {
    if (!this.stats.examHallMode) return '';
    const m = String(Math.floor(this.examHallSecondsLeft / 60)).padStart(2, '0');
    const s = String(this.examHallSecondsLeft % 60).padStart(2, '0');
    const pct = Math.max(0, Math.min(100, Math.round((this.examHallSecondsLeft / 300) * 100)));
    const showFiveMinWarn = this.examHallSecondsLeft <= 300;
    const warnText =
      this.examHallSecondsLeft === 0
        ? '⏰ 試験終了！見直しを完了しよう！'
        : this.examHallSecondsLeft <= 60
        ? '🚨 残り1分未満！マークミス厳禁！'
        : '⚠ 残り5分！解答の見直しと符号・桁ズレに注意！';
    return `
      <div class="exam-hall-bar" id="exam-hall-bar">
        <div class="exam-hall-row">
          <span>⏱ 本番プレッシャー演習（環境音 ON）残り <b id="exam-hall-time">${m}:${s}</b></span>
          ${showFiveMinWarn ? `<span class="exam-hall-warn" id="exam-hall-warn">${warnText}</span>` : ''}
        </div>
        <div class="exam-hall-track">
          <div class="exam-hall-fill" id="exam-hall-fill" style="width:${pct}%;"></div>
        </div>
      </div>
    `;
  }

  private updateExamHallBar(): void {
    const timeEl = this.root.querySelector<HTMLElement>('#exam-hall-time');
    const fillEl = this.root.querySelector<HTMLElement>('#exam-hall-fill');
    const warnEl = this.root.querySelector<HTMLElement>('#exam-hall-warn');
    const m = String(Math.floor(this.examHallSecondsLeft / 60)).padStart(2, '0');
    const s = String(this.examHallSecondsLeft % 60).padStart(2, '0');
    const pct = Math.max(0, Math.min(100, Math.round((this.examHallSecondsLeft / 300) * 100)));
    if (timeEl) timeEl.textContent = `${m}:${s}`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    if (warnEl) {
      warnEl.textContent =
        this.examHallSecondsLeft === 0
          ? '⏰ 試験終了！見直しを完了しよう！'
          : this.examHallSecondsLeft <= 60
          ? '🚨 残り1分未満！マークミス厳禁！'
          : '⚠ 残り5分！解答の見直しと符号・桁ズレに注意！';
    }
  }

  private bindConstantsDrawer(): void {
    const drawer = this.root.querySelector<HTMLElement>('#constants-drawer');
    const btn = this.root.querySelector<HTMLButtonElement>('#btn-toggle-constants');
    if (!drawer || !btn) return;
    btn.addEventListener('click', () => {
      audio.playClick();
      this.constantsDrawerOpen = !this.constantsDrawerOpen;
      drawer.classList.toggle('open', this.constantsDrawerOpen);
      btn.textContent = this.constantsDrawerOpen ? '✕ 閉じる' : '📐 定数シート';
    });
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      if (!this.paused && this.activeStage) {
        this.activeStage.update(dt);
        this.drawActiveCanvas();
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private drawActiveCanvas(): void {
    if (!this.canvas || !this.ctx || !this.activeStage) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    this.ctx.save();
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.activeStage.render(this.ctx, w, h);
    this.ctx.restore();
  }

  private resizeCanvas(): void {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.drawActiveCanvas();
    }
  }

  public navigate(next: ScreenId, opts?: { preserveRunContext?: boolean }): void {
    audio.playClick();
    stopSpeaking();
    this.closeModal();
    if (!opts?.preserveRunContext && !next.startsWith('stage_')) {
      this.activeRevengePlan = null;
      this.activeCustomRun = null;
      this.activeGhostRun = null;
    }
    if (this.activeDimCtrl) {
      this.activeDimCtrl.destroy();
      this.activeDimCtrl = null;
    }
    if (this.activeEstCtrl) {
      this.activeEstCtrl.destroy();
      this.activeEstCtrl = null;
    }
    if (this.activeStage) {
      this.activeStage.unmount();
      this.activeStage = null;
      this.activeStageMeta = null;
    }
    this.canvas = null;
    this.ctx = null;
    this.selectedAreaFilter = 'all';
    this.screen = next;

    // Step 59: Exam Hall ambient audio & timer on stage / fusion boss screens
    const isStageLike = next.startsWith('stage_') || next === 'fusion_boss';
    if (isStageLike) {
      this.examHallSecondsLeft = 300;
    }
    audio.setExamHallAmbient(this.stats.examHallMode && isStageLike);

    // Step 50: Adaptive BGM selection
    const isEnergetic = ENERGETIC_SCREENS.has(next) || Boolean(this.activeGhostRun);
    audio.setBgmMode(isEnergetic ? 'energetic' : 'lofi');

    this.render();
  }

  private renderStatsHudHtml(): string {
    const cleared = this.stats.clearedStages.length;
    const total = PLAYABLE_STAGES.length;
    const acc = getAccuracyRate(this.stats);
    const muteLabel = audio.isMuted() ? '🔇' : '🔊';
    const pomoIcon = this.pomoPhase === 'focus' ? '🍅' : '☕';
    const pomoState = this.pomoRunning ? '⏸' : '▶';
    const oneHandLabel = this.stats.oneHandedMode ? '📱片手ON' : '📱片手';
    return `
      <div class="stats-hud" id="global-stats-hud">
        <button class="pomo-chip ${this.pomoPhase === 'break' ? 'break' : ''}" id="btn-pomo-widget" title="ポモドーロ集中タイマー（クリックで開始/一時停止）">
          ${pomoIcon} ${this.formatPomoTime()} ${pomoState}
        </button>
        <span class="stat-chip">クリア <b>${cleared}/${total}</b></span>
        <span class="stat-chip combo">コンボ <b>${this.stats.comboStreak}</b></span>
        <span class="stat-chip acc">正解率 <b>${acc}%</b></span>
        <button class="btn-audio-mini ${this.stats.oneHandedMode ? 'active' : ''}" id="btn-quick-onehand" title="電車内・片手操作モード切替">${oneHandLabel}</button>
        <button class="btn-audio-mini" id="btn-quick-mute">${muteLabel}</button>
      </div>
    `;
  }

  private refreshStatsHud(): void {
    const hud = this.root.querySelector('#global-stats-hud');
    if (hud) {
      hud.outerHTML = this.renderStatsHudHtml();
      this.bindQuickAudioBtn();
    }
  }

  private bindQuickAudioBtn(): void {
    this.root.querySelector('#btn-quick-mute')?.addEventListener('click', () => {
      const nextMute = !audio.isMuted();
      audio.setMuted(nextMute);
      if (!nextMute) audio.playClick();
      this.refreshStatsHud();
    });
    this.root.querySelector('#btn-quick-onehand')?.addEventListener('click', () => {
      this.stats.oneHandedMode = !this.stats.oneHandedMode;
      this.applyAccessibilityTheme();
      saveStats(this.stats);
      audio.playClick();
      this.refreshStatsHud();
      this.resizeCanvas();
      this.showToast(
        this.stats.oneHandedMode
          ? '📱 電車内・片手操作モード ON（操作UIを下部へ配置）'
          : '📱 片手操作モード OFF（標準レイアウト）',
        'info',
        1800
      );
    });
    this.root.querySelector('#btn-pomo-widget')?.addEventListener('click', () => {
      audio.playClick();
      this.pomoRunning = !this.pomoRunning;
      this.updatePomoChipText();
    });
  }

  private render(): void {
    if (this.screen === 'title') {
      this.renderTitleScreen();
    } else if (this.screen === 'map_physics') {
      this.renderStageMap('physics');
    } else if (this.screen === 'map_chemistry') {
      this.renderStageMap('chemistry');
    } else if (this.screen === 'graph_exam') {
      this.renderGraphExamScreen();
    } else if (this.screen === 'codex') {
      this.renderCodexScreen();
    } else if (this.screen === 'exam_sprint') {
      this.renderExamSprintScreen();
    } else if (this.screen === 'rank_card') {
      this.renderRankCardScreen();
    } else if (this.screen === 'custom_lab') {
      this.renderCustomLabScreen();
    } else if (this.screen === 'proof_builder') {
      this.renderProofBuilderScreen();
    } else if (this.screen === 'dimension_validator') {
      this.renderDimensionValidatorScreen();
    } else if (this.screen === 'sigfig_rush') {
      this.renderSigFigRushScreen();
    } else if (this.screen === 'dialogue_hunter') {
      this.renderDialogueHunterScreen();
    } else if (this.screen === 'mistake_notebook') {
      this.renderMistakeNotebookScreen();
    } else if (this.screen === 'ghost_duel') {
      this.renderGhostDuelScreen();
    } else if (this.screen === 'achievements') {
      this.renderAchievementsScreen();
    } else if (this.screen === 'fusion_boss') {
      this.renderFusionBossScreen();
    } else if (this.screen === 'estimation_rush') {
      this.renderEstimationRushScreen();
    } else {
      this.renderStageScreen(this.screen);
    }
    this.bindQuickAudioBtn();
  }

  // ===== TITLE SCREEN (PORTAL) =====
  private renderTitleScreen(): void {
    const physCleared = PLAYABLE_PHYSICS_STAGES.filter((s) =>
      this.stats.clearedStages.includes(s.id)
    ).length;
    const chemCleared = PLAYABLE_CHEMISTRY_STAGES.filter((s) =>
      this.stats.clearedStages.includes(s.id)
    ).length;
    const codexUnlocked = this.stats.clearedStages.length;
    const { overall } = computeOverallRank(this.stats);
    const daily = getTodayDailyChallenge();
    const dPhysDone = this.stats.dailyToday.date === daily.dateKey && this.stats.dailyToday.physics;
    const dChemDone = this.stats.dailyToday.date === daily.dateKey && this.stats.dailyToday.chemistry;
    const dailyAllDone = dPhysDone && dChemDone;
    const fusionBasicsCleared = physCleared >= 1 && chemCleared >= 1;
    const fusionClearedCount = this.stats.fusionBossCleared.length;
    const plan = computeCountdownPlan(this.stats);

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <span class="pill-badge">SCREEN 01 / PORTAL</span>
            <span class="screen-title">起動画面（2教科選択ポータル）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          <div class="title-layout">
            <section class="title-banner">
              <h1>LAW BREAKER</h1>
              <p class="subtitle">物理 × 化学 大学受験サバイバルRPG</p>
            </section>

            ${renderCountdownPlannerHtml(this.stats)}

            <section class="daily-card">
              <div class="daily-left">
                <strong>🌅 毎日5分・朝練デイリーチャレンジ（連続 ${this.stats.dailyStreak} 日）</strong>
                <div class="daily-btns">
                  <button class="btn-secondary ${dPhysDone ? 'active' : ''}" id="btn-daily-phys" style="font-size:11.5px; padding:4px 10px;">
                    ${dPhysDone ? '✓ ' : '▶ '}物理：${daily.physics.title}
                  </button>
                  <button class="btn-secondary ${dChemDone ? 'active' : ''}" id="btn-daily-chem" style="font-size:11.5px; padding:4px 10px;">
                    ${dChemDone ? '✓ ' : '▶ '}化学：${daily.chemistry.title}
                  </button>
                  <button class="btn-secondary" id="btn-daily-omikuji" style="font-size:11.5px; padding:4px 10px; border-color:#dc2626; color:#b91c1c;">
                    🎍 ${dailyAllDone ? '合格おみくじを引く！' : `名言ガチャ (${this.stats.unlockedQuotes.length}/${SCIENTIST_QUOTES.length})`}
                  </button>
                </div>
              </div>
              ${renderStreakCalendarHtml(this.stats)}
            </section>

            <section class="route-grid">
              <div class="route-card physics" id="btn-route-physics" role="button" tabindex="0">
                <span class="route-progress-tag">攻略状況 ${physCleared} / ${PLAYABLE_PHYSICS_STAGES.length} ステージ</span>
                <h2>PHYSICS（物理ルート）</h2>
                <div class="route-areas">力学・熱・波・電磁気・原子</div>
                <div class="route-desc">法則アクション＆ギミック突破</div>
                <button class="route-cta" type="button">START PHYSICS</button>
              </div>

              <div class="route-card chemistry" id="btn-route-chemistry" role="button" tabindex="0">
                <span class="route-progress-tag">攻略状況 ${chemCleared} / ${PLAYABLE_CHEMISTRY_STAGES.length} ステージ</span>
                <h2>CHEMISTRY（化学ルート）</h2>
                <div class="route-areas">理論・無機・有機・高分子</div>
                <div class="route-desc">分子クラフト＆実験バトル</div>
                <button class="route-cta" type="button">START CHEMISTRY</button>
              </div>
            </section>

            <section class="portal-modes-grid eight-col">
              <button class="portal-mode-btn fusion" id="btn-open-fusion">
                <span class="pm-title">🔥 物理×化学 融合ボス戦</span>
                <span class="pm-sub">${
                  fusionBasicsCleared
                    ? `解放済・撃破 ${fusionClearedCount}/2`
                    : `体験挑戦可 (${fusionClearedCount}/2)`
                }</span>
              </button>
              <button class="portal-mode-btn estimation" id="btn-open-estimation">
                <span class="pm-title">⚡ 桁数・概算トレ 10s</span>
                <span class="pm-sub">電卓なし即答・最高 ${this.stats.estimationBestScore}pt</span>
              </button>
              <button class="portal-mode-btn proof" id="btn-open-proof">
                <span class="pm-title">📝 二次記述ステップビルド</span>
                <span class="pm-sub">法則カード配列で論理立式</span>
              </button>
              <button class="portal-mode-btn dim" id="btn-open-dim">
                <span class="pm-title">📐 単位・次元解析 15s</span>
                <span class="pm-sub">誤単位を即タップ・最高 ${this.stats.dimBestScore}pt</span>
              </button>
              <button class="portal-mode-btn sigfig" id="btn-open-sigfig">
                <span class="pm-title">🔢 有効数字・近似ラッシュ</span>
                <span class="pm-sub">(1+x)^n ≈ 1+nx で壁破壊</span>
              </button>
              <button class="portal-mode-btn dialogue" id="btn-open-dialogue">
                <span class="pm-title">💬 共通テスト会話文指摘</span>
                <span class="pm-sub">誤発言を見抜いて訂正</span>
              </button>
              <button class="portal-mode-btn codex" id="btn-open-codex">
                <span class="pm-title">📖 公式図鑑・語呂・名言</span>
                <span class="pm-sub">CODEX (${codexUnlocked}/${PLAYABLE_STAGES.length})</span>
              </button>
              <button class="portal-mode-btn sprint" id="btn-open-sprint">
                <span class="pm-title">⏱ 共通テスト60秒アタック</span>
                <span class="pm-sub">5問連戦・ベスト ${this.stats.bestSprintScore}点</span>
              </button>
            </section>

            <section class="title-bottom-bar three-col">
              <button class="btn-portal-sub" id="btn-open-revenge">
                <span>🤖 弱点リベンジAI</span>
                <span class="sub-note">(👻 ゴースト対戦も可)</span>
              </button>
              <button class="btn-portal-sub" id="btn-open-mistakes">
                <span>📓 ミスノート ＆ 🏅 実績</span>
                <span class="sub-note">(${this.stats.mistakes.length}件 / ${this.stats.unlockedTrophies.length}個)</span>
              </button>
              <button class="btn-portal-sub" id="btn-stats-settings">
                <span>⚙ 設定・音声・本番モード</span>
                <span class="sub-note">(RANK ${overall.letter})</span>
              </button>
            </section>
          </div>
        </main>
      </div>
    `;

    // Step 60: Countdown Planner date & quick jump
    this.root.querySelector<HTMLInputElement>('#input-exam-date')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLInputElement).value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        this.stats.examDate = val;
        saveStats(this.stats);
        audio.playClick();
        this.renderTitleScreen();
        this.bindQuickAudioBtn();
      }
    });
    this.root.querySelector('#btn-plan-phys')?.addEventListener('click', () => {
      if (plan.recommendedPhys.screenId) this.navigate(plan.recommendedPhys.screenId);
    });
    this.root.querySelector('#btn-plan-chem')?.addEventListener('click', () => {
      if (plan.recommendedChem.screenId) this.navigate(plan.recommendedChem.screenId);
    });

    this.root.querySelector('#btn-daily-phys')?.addEventListener('click', () => {
      if (daily.physics.screenId) this.navigate(daily.physics.screenId);
    });
    this.root.querySelector('#btn-daily-chem')?.addEventListener('click', () => {
      if (daily.chemistry.screenId) this.navigate(daily.chemistry.screenId);
    });
    this.root.querySelector('#btn-daily-omikuji')?.addEventListener('click', () => {
      audio.playClick();
      this.openOmikujiGachaModal(dailyAllDone);
    });
    this.root.querySelector('#btn-route-physics')?.addEventListener('click', () => this.navigate('map_physics'));
    this.root.querySelector('#btn-route-chemistry')?.addEventListener('click', () => this.navigate('map_chemistry'));
    this.root.querySelector('#btn-open-fusion')?.addEventListener('click', () => this.navigate('fusion_boss'));
    this.root.querySelector('#btn-open-estimation')?.addEventListener('click', () => this.navigate('estimation_rush'));
    this.root.querySelector('#btn-open-proof')?.addEventListener('click', () => this.navigate('proof_builder'));
    this.root.querySelector('#btn-open-dim')?.addEventListener('click', () => this.navigate('dimension_validator'));
    this.root.querySelector('#btn-open-sigfig')?.addEventListener('click', () => this.navigate('sigfig_rush'));
    this.root.querySelector('#btn-open-dialogue')?.addEventListener('click', () => this.navigate('dialogue_hunter'));
    this.root.querySelector('#btn-open-codex')?.addEventListener('click', () => this.navigate('codex'));
    this.root.querySelector('#btn-open-sprint')?.addEventListener('click', () => this.navigate('exam_sprint'));
    this.root.querySelector('#btn-open-revenge')?.addEventListener('click', () => {
      audio.playClick();
      this.openRevengeBriefingModal();
    });
    this.root.querySelector('#btn-open-mistakes')?.addEventListener('click', () => this.navigate('mistake_notebook'));
    this.root.querySelector('#btn-stats-settings')?.addEventListener('click', () => {
      audio.playClick();
      this.openStatsModal();
    });
  }

  private toggleBookmark(stageId: string): void {
    const idx = this.stats.bookmarkedStages.indexOf(stageId);
    if (idx >= 0) {
      this.stats.bookmarkedStages.splice(idx, 1);
    } else {
      this.stats.bookmarkedStages.push(stageId);
    }
    audio.playClick();
    saveStats(this.stats);
  }

  // ===== STAGE SELECT MAP =====
  private renderStageMap(subject: 'physics' | 'chemistry'): void {
    const isPhys = subject === 'physics';
    const areas = isPhys ? PHYSICS_AREAS : CHEMISTRY_AREAS;
    const bookmarkedSet = new Set(this.stats.bookmarkedStages);
    const tier = this.stats.difficultyTier;

    const tabsHtml = [
      `<button class="area-tab ${this.selectedAreaFilter === 'all' ? `active ${isPhys ? 'phys' : 'chem'}` : ''}" data-area="all">すべて</button>`,
      `<button class="area-tab ${this.selectedAreaFilter === 'bookmarks' ? `active ${isPhys ? 'phys' : 'chem'}` : ''}" data-area="bookmarks">★ ピン留め一覧</button>`,
      ...areas.map(
        (a) =>
          `<button class="area-tab ${this.selectedAreaFilter === a.name ? `active ${isPhys ? 'phys' : 'chem'}` : ''}" data-area="${a.name}">${a.name}</button>`
      ),
    ].join('');

    const renderCard = (st: StageMeta) => {
      const isCleared = this.stats.clearedStages.includes(st.id);
      const isStarred = bookmarkedSet.has(st.id);
      const cls = st.playable
        ? `stage-card playable ${isCleared ? 'cleared' : ''}`
        : 'stage-card upcoming';
      const badgeHtml = isCleared
        ? '<span class="stage-badge clear">CLEAR ✓</span>'
        : st.playable
        ? '<span class="stage-badge play">PLAY</span>'
        : '<span class="stage-badge soon">準備中</span>';
      return `
        <div class="${cls}" data-stage-id="${st.id}" role="button" tabindex="0">
          <div class="stage-card-top">
            <span class="stage-code">${st.code}</span>
            <div class="btn-row">
              <button class="btn-star ${isStarred ? 'starred' : ''}" data-star-id="${st.id}" title="あとで復習ピン留め">${isStarred ? '★' : '☆'}</button>
              ${badgeHtml}
            </div>
          </div>
          <div class="stage-name">${st.title}</div>
          <div class="stage-desc">${st.subtitle}</div>
          <div class="stage-formula">${st.formula}</div>
        </div>
      `;
    };

    let areasHtml = '';
    if (this.selectedAreaFilter === 'bookmarks') {
      const starredStages = STAGES.filter((s) => s.subject === subject && bookmarkedSet.has(s.id));
      areasHtml =
        starredStages.length === 0
          ? `<section class="area-section ${isPhys ? 'phys-accent' : 'chem-accent'}">
               <p style="font-size:13px; font-weight:700; color:var(--ink-muted);">
                 ピン留めされたステージはまだありません。各ステージの「☆」ボタンをタップするとここに登録されます！
               </p>
             </section>`
          : `<section class="area-section ${isPhys ? 'phys-accent' : 'chem-accent'}">
               <div class="area-section-title"><h3>★ ピン留め復習リスト</h3><span class="area-sub">${starredStages.length} ステージ</span></div>
               <div class="stage-grid">${starredStages.map(renderCard).join('')}</div>
             </section>`;
    } else {
      const filteredAreas =
        this.selectedAreaFilter === 'all'
          ? areas
          : areas.filter((a) => a.name === this.selectedAreaFilter);
      areasHtml = filteredAreas
        .map((area) => {
          const stagesInArea = STAGES.filter((s) => s.subject === subject && s.area === area.name);
          return `
            <section class="area-section ${isPhys ? 'phys-accent' : 'chem-accent'}">
              <div class="area-section-title">
                <h3>${area.name}エリア</h3>
                <span class="area-sub">${area.description}</span>
              </div>
              <div class="stage-grid">${stagesInArea.map(renderCard).join('')}</div>
            </section>
          `;
        })
        .join('');
    }

    const tierDesc =
      tier === 'med'
        ? '最難関・医歯薬コース：ひっかけ＆実験考察クイズ優先・高精度判定'
        : tier === 'kokkoritsu'
        ? '難関国公立二次コース：考察問題優先・記述ステップ連携'
        : '共通テスト8割突破コース：標準計算＆基礎法則をしっかり定着';

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge ${isPhys ? 'phys' : 'chem'}">${isPhys ? 'PHYSICS MAP' : 'CHEMISTRY MAP'}</span>
            <span class="screen-title">${isPhys ? '物理ルート：ステージ選択（5分野）' : '化学ルート：ステージ選択（4分野）'}</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          <div class="tier-bar">
            <span style="font-size:12px; font-weight:700; color:var(--ink-dark);">🎓 志望校コース：</span>
            <button class="tier-btn ${tier === 'kyotsu' ? 'active' : ''}" data-tier="kyotsu">共通テスト8割突破</button>
            <button class="tier-btn ${tier === 'kokkoritsu' ? 'active kokkoritsu' : ''}" data-tier="kokkoritsu">難関国公立二次</button>
            <button class="tier-btn ${tier === 'med' ? 'active med' : ''}" data-tier="med">最難関・医歯薬</button>
            <span style="font-size:11.5px; color:var(--ink-muted); font-weight:700; margin-left:auto;">${tierDesc}</span>
          </div>

          <div class="map-header-bar">
            <div class="area-tabs" id="area-tabs">${tabsHtml}</div>
            <div class="map-actions-row">
              <button class="btn-map-tool" id="btn-map-fusion" style="border-color:#7c3aed; color:#6d28d9; background:#f5f3ff;">🔥 融合ボス戦</button>
              <button class="btn-map-tool codex" id="btn-map-codex">📖 公式図鑑</button>
              <button class="btn-map-tool custom" id="btn-map-custom">🧪 カスタムラボ</button>
              <button class="btn-graph-exam" id="btn-open-graph-exam">📊 実験グラフ考察</button>
            </div>
          </div>
          <div class="areas-container">${areasHtml}</div>
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#btn-map-fusion')?.addEventListener('click', () => this.navigate('fusion_boss'));
    this.root.querySelector('#btn-map-codex')?.addEventListener('click', () => {
      this.codexFilter = subject;
      this.navigate('codex');
    });
    this.root.querySelector('#btn-map-custom')?.addEventListener('click', () => this.navigate('custom_lab'));
    this.root.querySelector('#btn-open-graph-exam')?.addEventListener('click', () => this.navigate('graph_exam'));

    this.root.querySelectorAll<HTMLButtonElement>('[data-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.stats.difficultyTier = btn.dataset.tier as DifficultyTier;
        saveStats(this.stats);
        this.renderStageMap(subject);
        this.bindQuickAudioBtn();
      });
    });

    this.root.querySelectorAll('#area-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.selectedAreaFilter = (btn as HTMLElement).dataset.area || 'all';
        this.renderStageMap(subject);
        this.bindQuickAudioBtn();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-star-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleBookmark(btn.dataset.starId!);
        this.renderStageMap(subject);
        this.bindQuickAudioBtn();
      });
    });

    this.root.querySelectorAll('.stage-card.playable').forEach((card) => {
      card.addEventListener('click', () => {
        const id = (card as HTMLElement).dataset.stageId!;
        const meta = getStageById(id);
        if (meta?.screenId) {
          this.activeRevengePlan = null;
          this.activeCustomRun = null;
          this.activeGhostRun = null;
          this.navigate(meta.screenId);
        }
      });
    });
  }

  // ===== STEP 29: 共通テスト実践：実験グラフ考察モード =====
  private renderGraphExamScreen(): void {
    this.activeStageMeta = null;

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <button class="btn-back" id="btn-back-phys">物理マップ</button>
            <button class="btn-back" id="btn-back-chem">化学マップ</button>
            <span class="pill-badge" style="background:#ea580c;">共通テスト実践</span>
            <span class="screen-title">実験グラフ考察モード（物理 × 化学）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          <div class="stage-workspace">
            <div class="stage-canvas-wrap">
              <div class="stage-banner-toast" id="stage-toast"></div>
              <canvas id="stage-canvas"></canvas>
            </div>
            <div class="stage-controls-deck" id="stage-controls"></div>
          </div>
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#btn-back-phys')?.addEventListener('click', () => this.navigate('map_physics'));
    this.root.querySelector('#btn-back-chem')?.addEventListener('click', () => this.navigate('map_chemistry'));

    this.canvas = this.root.querySelector<HTMLCanvasElement>('#stage-canvas');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.toastEl = this.root.querySelector('#stage-toast');
    const controlsHost = this.root.querySelector<HTMLElement>('#stage-controls')!;

    this.activeStage = new GraphExamMode((isCorrect) => {
      this.stats.quizTotal += 1;
      if (isCorrect) {
        this.stats.quizCorrect += 1;
        this.stats.comboStreak += 1;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
      } else {
        this.stats.comboStreak = 0;
      }
      this.persistAndCheckTrophies();
      this.refreshStatsHud();
    });

    if (this.canvas) {
      this.activeStage.mount(this.canvas, controlsHost, {
        showToast: (text, kind, durationMs = 2400) => this.showToast(text, kind, durationMs),
        onSolve: () => {},
      });
      this.resizeCanvas();
      this.drawActiveCanvas();
    }
  }

  // ===== STEP 31 + STEP 44: 公式・反応式図鑑 ＆ 暗記語呂合わせデッキ =====
  private renderCodexScreen(): void {
    const unlockedSet = new Set(this.stats.clearedStages);
    const unlockedCount = CODEX_ENTRIES.filter((c) => unlockedSet.has(c.stageId)).length;

    let bodyGridHtml = '';
    if (this.codexFilter === 'quotes') {
      const unlockedQuotes = new Set(this.stats.unlockedQuotes);
      bodyGridHtml = SCIENTIST_QUOTES.map((q) => {
        const has = unlockedQuotes.has(q.id);
        if (!has) {
          return `
            <article class="codex-card locked">
              <div class="codex-card-head">
                <span class="stage-code">${q.field}</span>
                <span class="stage-badge soon">🔒 未収集</span>
              </div>
              <div class="stage-name" style="color:#64748b;">？？？の科学者名言カード</div>
              <div class="codex-locked-silhouette">
                <span>SCIENTIST QUOTE CARD</span>
                <span style="font-size:11px; color:#334155;">朝練デイリー達成・合格おみくじガチャで解放！</span>
              </div>
            </article>
          `;
        }
        return `
          <article class="codex-card unlocked phys" style="border-color:#eab308;">
            <div class="codex-card-head">
              <span class="stage-code" style="background:#b45309;">${q.icon} ${q.field}</span>
              <span class="stage-badge clear">収集済 ✓</span>
            </div>
            <div class="stage-name">${q.scientist}</div>
            <div style="font-size:11px; color:var(--ink-muted); font-weight:700;">${q.era}</div>
            <div class="quote-text">${q.quote}</div>
            <div class="quote-tip">💡 ${q.studyTip}</div>
          </article>
        `;
      }).join('');
    } else if (this.codexFilter === 'mnemonics') {
      bodyGridHtml = MNEMONIC_CARDS.map(
        (m) => `
          <article class="codex-card unlocked chem">
            <div class="codex-card-head">
              <span class="stage-code" style="background:#7c3aed;">${m.categoryLabel}</span>
              <span class="stage-badge clear">暗記カード</span>
            </div>
            <div class="stage-name">${m.title}</div>
            <div class="codex-svg-box">${m.visualSvg}</div>
            <div class="codex-formula-box phys" style="background:#f5f3ff; color:#5b21b6; border-left-color:#7c3aed;">
              🎵 語呂合わせ：${m.mnemonic}
            </div>
            <div class="codex-trap-box">
              <strong>📌 重要ポイント</strong>
              <ul>${m.keyPoints.map((pt) => `<li>${pt}</li>`).join('')}</ul>
            </div>
            <div class="codex-sub-formula">💡 ${m.examTip}</div>
          </article>
        `
      ).join('');
    } else {
      const filtered =
        this.codexFilter === 'all'
          ? CODEX_ENTRIES
          : CODEX_ENTRIES.filter((c) => c.subject === this.codexFilter);

      bodyGridHtml = filtered
        .map((entry) => {
          const unlocked = unlockedSet.has(entry.stageId);
          const stageMeta = getStageById(entry.stageId);
          const isPhys = entry.subject === 'physics';
          if (!unlocked) {
            return `
              <article class="codex-card locked">
                <div class="codex-card-head">
                  <span class="stage-code">${entry.code}</span>
                  <span class="stage-badge soon">🔒 未解放</span>
                </div>
                <div class="stage-name" style="color:#64748b;">？？？【${entry.area}】</div>
                <div class="codex-locked-silhouette">
                  <span>ENCRYPTED LAW DATA</span>
                  <span style="font-size:11px; color:#334155;">解放条件：${stageMeta?.code ?? entry.stageId}「${entry.title}」をクリア</span>
                </div>
                <button class="btn-secondary codex-go-stage" data-screen="${stageMeta?.screenId ?? ''}" style="align-self:flex-start; font-size:12px;">
                  このステージに挑戦する →
                </button>
              </article>
            `;
          }
          return `
            <article class="codex-card unlocked ${isPhys ? 'phys' : 'chem'}">
              <div class="codex-card-head">
                <span class="stage-code" style="background:${isPhys ? '#1d4ed8' : '#0f766e'};">${entry.code} / ${entry.area}</span>
                <span class="stage-badge clear">UNLOCKED ✓</span>
              </div>
              <div class="stage-name">${entry.title}</div>
              <div class="codex-svg-box">${entry.svgDiagram}</div>
              <div class="codex-formula-box ${isPhys ? 'phys' : 'chem'}">${entry.keyFormula}</div>
              <div class="codex-sub-formula">${entry.subFormula}</div>
              <div class="codex-trap-box">
                <strong>⚠ 入試のひっかけポイント</strong>
                <ul>${entry.examTraps.map((t) => `<li>${t}</li>`).join('')}</ul>
              </div>
            </article>
          `;
        })
        .join('');
    }

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <button class="btn-back" id="btn-back-phys">物理マップ</button>
            <button class="btn-back" id="btn-back-chem">化学マップ</button>
            <span class="pill-badge phys">LAW CODEX</span>
            <span class="screen-title">公式・反応式図鑑 ＆ 語呂・名言（収集 ${unlockedCount}/${CODEX_ENTRIES.length}）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          <div class="map-header-bar">
            <div class="area-tabs" id="codex-tabs">
              <button class="area-tab ${this.codexFilter === 'all' ? 'active phys' : ''}" data-filter="all">すべて (${CODEX_ENTRIES.length})</button>
              <button class="area-tab ${this.codexFilter === 'physics' ? 'active phys' : ''}" data-filter="physics">物理 (12)</button>
              <button class="area-tab ${this.codexFilter === 'chemistry' ? 'active chem' : ''}" data-filter="chemistry">化学 (9)</button>
              <button class="area-tab ${this.codexFilter === 'mnemonics' ? 'active chem' : ''}" data-filter="mnemonics">🧠 暗記＆語呂合わせ (${MNEMONIC_CARDS.length})</button>
              <button class="area-tab ${this.codexFilter === 'quotes' ? 'active phys' : ''}" data-filter="quotes">🎴 科学者名言 (${this.stats.unlockedQuotes.length}/${SCIENTIST_QUOTES.length})</button>
            </div>
            <span class="stat-chip">図鑑達成率 <b>${Math.round((unlockedCount / CODEX_ENTRIES.length) * 100)}%</b></span>
          </div>
          <div class="codex-grid">${bodyGridHtml}</div>
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#btn-back-phys')?.addEventListener('click', () => this.navigate('map_physics'));
    this.root.querySelector('#btn-back-chem')?.addEventListener('click', () => this.navigate('map_chemistry'));

    this.root.querySelectorAll('#codex-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.codexFilter = ((btn as HTMLElement).dataset.filter as 'all' | 'physics' | 'chemistry' | 'mnemonics' | 'quotes') || 'all';
        this.renderCodexScreen();
        this.bindQuickAudioBtn();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('.codex-go-stage').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = btn.dataset.screen as ScreenId;
        if (sc) this.navigate(sc);
      });
    });
  }

  // ===== STEP 32: 弱点リベンジAI BRIEFING MODAL =====
  private openRevengeBriefingModal(): void {
    this.closeModal();
    const plan = generateRevengeMedley(this.stats);
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const listHtml = plan.items
      .map((item, idx) => {
        const badgeText =
          item.fails > 0 || item.quizWrongs > 0
            ? `失敗 ${item.fails}回 ／ 誤答 ${item.quizWrongs}回`
            : '入試頻出ピックアップ';
        return `
          <div class="revenge-item">
            <div>
              <strong>STAGE ${idx + 1}：${item.stage.title}</strong>
              <div class="rv-note">🔧 ${item.remixNote}</div>
            </div>
            <span class="stage-badge soon" style="background:#ede9fe; color:#5b21b6;">${badgeText}</span>
          </div>
        `;
      })
      .join('');

    backdrop.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <h2>🤖 弱点リベンジAI（3ステージ特訓メドレー）</h2>
          <button class="btn-secondary" id="modal-close">閉じる</button>
        </div>
        <p style="font-size:13px; font-weight:700; color:#334155; line-height:1.5;">${plan.summaryText}</p>
        <div class="revenge-list">${listHtml}</div>
        <div class="modal-actions">
          <button class="btn-secondary" id="rv-cancel">キャンセル</button>
          <button class="btn-primary" id="rv-start" style="background:#7c3aed;">🔥 特訓メドレーを開始（全3ステージ）</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    this.modalEl = backdrop;

    const closeFn = () => {
      audio.playClick();
      this.closeModal();
    };
    backdrop.querySelector('#modal-close')?.addEventListener('click', closeFn);
    backdrop.querySelector('#rv-cancel')?.addEventListener('click', closeFn);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeFn();
    });

    backdrop.querySelector('#rv-start')?.addEventListener('click', () => {
      this.activeRevengePlan = plan;
      this.revengeStepIndex = 0;
      this.activeCustomRun = null;
      const first = plan.items[0];
      if (first?.stage.screenId) {
        this.navigate(first.stage.screenId, { preserveRunContext: true });
      }
    });
  }

  // ===== STEP 33: 共通テスト60秒タイムアタック =====
  private renderExamSprintScreen(): void {
    this.activeStageMeta = null;

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:#ea580c;">EXAM SPRINT 60s</span>
            <span class="screen-title">共通テスト60秒タイムアタック（5問連戦）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          <div class="stage-workspace">
            <div class="stage-canvas-wrap">
              <div class="stage-banner-toast" id="stage-toast"></div>
              <canvas id="stage-canvas"></canvas>
            </div>
            <div class="stage-controls-deck" id="stage-controls"></div>
          </div>
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));

    this.canvas = this.root.querySelector<HTMLCanvasElement>('#stage-canvas');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.toastEl = this.root.querySelector('#stage-toast');
    const controlsHost = this.root.querySelector<HTMLElement>('#stage-controls')!;

    this.activeStage = new ExamSprintMode((summary, answeredTotal, answeredCorrect) => {
      this.stats.sprintRuns += 1;
      this.stats.bestSprintScore = Math.max(this.stats.bestSprintScore, summary.sprintScore ?? 0);
      this.stats.quizTotal += answeredTotal;
      this.stats.quizCorrect += answeredCorrect;
      if (answeredCorrect > 0) {
        this.stats.comboStreak += answeredCorrect;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
      }
      saveStats(this.stats);
      this.lastRunSummary = summary;
      this.navigate('rank_card');
    });

    if (this.canvas) {
      this.activeStage.mount(this.canvas, controlsHost, {
        showToast: (text, kind, durationMs = 1000) => this.showToast(text, kind, durationMs),
        onSolve: () => {},
      });
      this.resizeCanvas();
      this.drawActiveCanvas();
    }
  }

  // ===== STEP 34: 受験生ランク＆戦績カード =====
  private renderRankCardScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:#b45309;">RANK CARD</span>
            <span class="screen-title">受験生ランク＆戦績カード</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          ${renderRankCardHtml(this.stats, this.lastRunSummary)}
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#rank-btn-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#rank-btn-codex')?.addEventListener('click', () => this.navigate('codex'));
    this.root.querySelector('#rank-btn-sprint')?.addEventListener('click', () => this.navigate('exam_sprint'));
    this.root.querySelector('#rank-btn-copy')?.addEventListener('click', () => {
      audio.playClick();
      const text = buildRankShareText(this.stats, this.lastRunSummary);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      const btn = this.root.querySelector<HTMLButtonElement>('#rank-btn-copy');
      if (btn) {
        btn.textContent = '✓ 戦績テキストをコピーしました！';
        window.setTimeout(() => {
          btn.textContent = '📋 戦績テキストをコピー';
        }, 1800);
      }
    });
  }

  // ===== STEP 35: カスタム問題メーカー（CUSTOM LAB） =====
  private renderCustomLabScreen(): void {
    const schema =
      CUSTOM_STAGE_SCHEMAS.find((s) => s.stageId === this.customLabStageId) ?? CUSTOM_STAGE_SCHEMAS[0];
    const unlocked = isStageUnlockedForCustom(this.stats, schema.stageId);
    const code = encodeChallengeCode({ stageId: schema.stageId, params: this.customLabParams });

    const stageTabsHtml = CUSTOM_STAGE_SCHEMAS.map((sc) => {
      const isSel = sc.stageId === schema.stageId;
      const isClr = isStageUnlockedForCustom(this.stats, sc.stageId);
      return `
        <button class="btn-secondary ${isSel ? 'active' : ''}" data-custom-stage="${sc.stageId}" style="font-size:12px;">
          ${isClr ? '✓' : '🔒'} ${sc.code} ${sc.title}
        </button>
      `;
    }).join('');

    const slidersHtml = schema.params
      .map((def) => {
        const val = this.customLabParams[def.key] ?? def.defaultValue;
        const displayVal = def.step < 1 ? val.toFixed(def.step <= 0.05 ? 2 : 1) : String(val);
        return `
          <div class="control-box" style="padding:8px 12px;">
            <div class="control-label-row">
              <span>${def.label}</span>
              <span class="control-val" id="cl-val-${def.key}">${displayVal} ${def.unit}</span>
            </div>
            <input type="range" class="cyber-slider cl-param-slider" data-key="${def.key}"
              min="${def.min}" max="${def.max}" step="${def.step}" value="${val}" ${unlocked ? '' : 'disabled'} />
            <div class="slider-bounds"><span>${def.min}${def.unit}</span><span>${def.max}${def.unit}</span></div>
          </div>
        `;
      })
      .join('');

    const samplesHtml = OFFICIAL_SAMPLE_CHALLENGES.map((sample, idx) => {
      return `
        <button class="btn-secondary cl-sample-btn" data-sample-idx="${idx}" style="width:100%; text-align:left; font-size:12px;">
          ▶ ${sample.name}
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge chem">CUSTOM LAB</span>
            <span class="screen-title">カスタム問題メーカー（数値アレンジ＆コード共有）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          <div class="custom-lab-grid">
            <section class="custom-panel">
              <h3>1. クリア済みステージの初期値をカスタマイズ</h3>
              <div class="custom-stage-pills">${stageTabsHtml}</div>
              ${
                unlocked
                  ? `<div class="custom-param-list">${slidersHtml}</div>
                     <div class="custom-preview-note" id="cl-solution-preview">💡 ${schema.describeSolution(this.customLabParams)}</div>
                     <div>
                       <div style="font-size:12px; font-weight:700; color:#334155; margin-bottom:4px;">共有用チャレンジコード：</div>
                       <div class="custom-code-box" id="cl-code-out">${code}</div>
                     </div>
                     <div class="btn-row">
                       <button class="btn-secondary" id="cl-btn-copy">📋 コードをコピー</button>
                       <button class="btn-primary" id="cl-btn-play" style="background:#0d9488;">▶ このカスタム問題に挑戦！</button>
                     </div>`
                  : `<div class="codex-trap-box" style="background:#f8fafc; border-color:#94a3b8; color:#334155;">
                       <strong>🔒 このステージは未クリアです</strong>
                       <p>「${schema.code}：${schema.title}」をクリアすると自由に数値カスタマイズして問題コードを発行できます！</p>
                       <p style="margin-top:6px;">右側の「挑戦コードを読み込む」や「先生からの挑戦状」は未クリアでもすぐ遊べます。</p>
                     </div>
                     <button class="btn-primary" id="cl-btn-go-clear" style="align-self:flex-start;">このステージをクリアしに行く →</button>`
              }
            </section>

            <section class="custom-panel">
              <h3>2. 友達・先生の挑戦コードを読み込んでプレイ</h3>
              <div style="font-size:12px; color:#475569; font-weight:700;">
                共有された <code>LB1-...</code> コードを貼り付けて「読み込んで挑戦！」を押してください。
              </div>
              <input type="text" id="cl-code-input" class="custom-code-box" placeholder="例: LB1-eyJzIjoicGh5c2ljc18xIi..." />
              <div id="cl-import-msg" style="font-size:12px; font-weight:700; color:#dc2626; min-height:16px;"></div>
              <button class="btn-primary" id="cl-btn-import">🔓 コードを読み込んで挑戦！</button>

              <div style="border-top:2px solid #e2e8f0; padding-top:10px; display:flex; flex-direction:column; gap:8px;">
                <div style="font-size:13px; font-weight:700; color:#0f172a;">📚 公式サンプル問題（すぐ遊べる！）</div>
                ${samplesHtml}
              </div>
            </section>
          </div>
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));

    this.root.querySelectorAll<HTMLButtonElement>('[data-custom-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const id = btn.dataset.customStage as PlayableStageId;
        this.customLabStageId = id;
        this.customLabParams = getDefaultParamsForStage(id);
        this.renderCustomLabScreen();
        this.bindQuickAudioBtn();
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('.cl-param-slider').forEach((slider) => {
      slider.addEventListener('input', () => {
        const key = slider.dataset.key!;
        const val = Number(slider.value);
        this.customLabParams[key] = val;
        const def = schema.params.find((p) => p.key === key);
        const valEl = this.root.querySelector(`#cl-val-${key}`);
        if (valEl && def) {
          const displayVal = def.step < 1 ? val.toFixed(def.step <= 0.05 ? 2 : 1) : String(val);
          valEl.textContent = `${displayVal} ${def.unit}`;
        }
        const previewEl = this.root.querySelector('#cl-solution-preview');
        if (previewEl) {
          previewEl.textContent = `💡 ${schema.describeSolution(this.customLabParams)}`;
        }
        const codeOut = this.root.querySelector('#cl-code-out');
        if (codeOut) {
          codeOut.textContent = encodeChallengeCode({ stageId: schema.stageId, params: this.customLabParams });
        }
        audio.playTick();
      });
    });

    this.root.querySelector('#cl-btn-copy')?.addEventListener('click', () => {
      audio.playClick();
      const latest = encodeChallengeCode({ stageId: schema.stageId, params: this.customLabParams });
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(latest).catch(() => {});
      }
      this.stats.customCodesCreated += 1;
      saveStats(this.stats);
      const btn = this.root.querySelector<HTMLButtonElement>('#cl-btn-copy');
      if (btn) {
        btn.textContent = '✓ コードをコピーしました！';
        window.setTimeout(() => {
          btn.textContent = '📋 コードをコピー';
        }, 1600);
      }
    });

    this.root.querySelector('#cl-btn-play')?.addEventListener('click', () => {
      this.stats.customCodesCreated += 1;
      saveStats(this.stats);
      this.launchCustomStage(schema.stageId, { ...this.customLabParams }, 'カスタム問題');
    });

    this.root.querySelector('#cl-btn-go-clear')?.addEventListener('click', () => {
      const meta = getStageById(schema.stageId);
      if (meta?.screenId) this.navigate(meta.screenId);
    });

    this.root.querySelector('#cl-btn-import')?.addEventListener('click', () => {
      const input = this.root.querySelector<HTMLInputElement>('#cl-code-input');
      const msg = this.root.querySelector<HTMLElement>('#cl-import-msg');
      const decoded = decodeChallengeCode(input?.value ?? '');
      if (!decoded) {
        audio.playQuizWrong();
        if (msg) msg.textContent = '無効なチャレンジコードです。「LB1-」で始まるコードを確認してください。';
        return;
      }
      this.launchCustomStage(decoded.stageId, decoded.params, '共有コード問題');
    });

    this.root.querySelectorAll<HTMLButtonElement>('.cl-sample-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.sampleIdx);
        const sample = OFFICIAL_SAMPLE_CHALLENGES[idx];
        if (sample) {
          this.launchCustomStage(
            sample.payload.stageId,
            { ...sample.payload.params },
            sample.payload.label ?? sample.name
          );
        }
      });
    });
  }

  private launchCustomStage(stageId: PlayableStageId, params: CustomStageParams, label: string): void {
    const meta = getStageById(stageId);
    if (!meta?.screenId) return;
    this.activeRevengePlan = null;
    this.activeCustomRun = { stageId, params, label };
    this.navigate(meta.screenId, { preserveRunContext: true });
  }

  // ===== STEP 36: 二次試験・記述ステップビルド（PROOF BUILDER） =====
  private renderProofBuilderScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge phys">PROOF BUILDER</span>
            <span class="screen-title">二次試験・記述ステップビルド（物理 × 化学）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body" id="proof-host"></main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    const host = this.root.querySelector<HTMLElement>('#proof-host')!;
    new ProofBuilderController(host, {
      onProblemCleared: () => {
        this.stats.proofClears += 1;
        this.stats.comboStreak += 1;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
        this.persistAndCheckTrophies();
        this.refreshStatsHud();
      },
      onMistake: (summary, subject) => {
        this.recordMistake('proof_builder', '二次記述ステップビルド', subject, 'quiz', summary);
      },
    });
  }

  // ===== STEP 37: 単位・次元解析チェック（DIMENSION VALIDATOR） =====
  private renderDimensionValidatorScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:#d97706;">DIMENSION 15s</span>
            <span class="screen-title">単位・次元解析チェック（15秒カウントダウン）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body" id="dim-host"></main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    const host = this.root.querySelector<HTMLElement>('#dim-host')!;
    this.activeDimCtrl = new DimensionValidatorController(host, {
      onFinish: (score, correct, total) => {
        this.stats.dimBestScore = Math.max(this.stats.dimBestScore, score);
        this.stats.quizTotal += total;
        this.stats.quizCorrect += correct;
        this.persistAndCheckTrophies();
        this.refreshStatsHud();
      },
      onMistake: (summary, subject) => {
        this.recordMistake('dimension_validator', '単位・次元解析チェック', subject, 'quiz', summary);
      },
    });
  }

  // ===== STEP 38: 有効数字・近似計算ラッシュ（SIG-FIG & APPROX RUSH） =====
  private renderSigFigRushScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge phys">SIG-FIG RUSH</span>
            <span class="screen-title">有効数字・近似計算ラッシュ</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body" id="sigfig-host"></main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    const host = this.root.querySelector<HTMLElement>('#sigfig-host')!;
    new SigFigRushController(host, {
      onFinish: (score, correct, total) => {
        this.stats.sigFigBestScore = Math.max(this.stats.sigFigBestScore, score);
        this.stats.quizTotal += total;
        this.stats.quizCorrect += correct;
        this.persistAndCheckTrophies();
        this.refreshStatsHud();
      },
      onMistake: (summary, subject) => {
        this.recordMistake('sigfig_rush', '有効数字・近似計算ラッシュ', subject, 'quiz', summary);
      },
    });
  }

  // ===== STEP 43: 共通テスト会話文・誤り指摘モード（DIALOGUE BUG HUNTER） =====
  private renderDialogueHunterScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge chem">DIALOGUE HUNTER</span>
            <span class="screen-title">共通テスト会話文・誤り指摘モード</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body" id="dlg-host"></main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    const host = this.root.querySelector<HTMLElement>('#dlg-host')!;
    new DialogueBugHunterController(host, {
      onScenarioCleared: () => {
        this.stats.dialogueClears += 1;
        this.stats.comboStreak += 1;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
        this.persistAndCheckTrophies();
        this.refreshStatsHud();
      },
      onMistake: (summary, subject) => {
        this.recordMistake('dialogue_hunter', '共通テスト会話文・誤り指摘', subject, 'quiz', summary);
      },
    });
  }

  // ===== STEP 48: 自動ミスノート（AUTO MISTAKE NOTEBOOK） =====
  private renderMistakeNotebookScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:#dc2626;">MISTAKE NOTE</span>
            <span class="screen-title">自動ミスノート（弱点1行解説ログ）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body">${renderMistakeNotebookBodyHtml(this.stats, this.mistakeFilter)}</main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelectorAll<HTMLButtonElement>('[data-mfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.mistakeFilter = (btn.dataset.mfilter as 'all' | SubjectId) || 'all';
        this.renderMistakeNotebookScreen();
        this.bindQuickAudioBtn();
      });
    });
    this.root.querySelector('#btn-copy-mistakes')?.addEventListener('click', () => {
      audio.playClick();
      const text = buildMistakeNotebookText(this.stats);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      const btn = this.root.querySelector<HTMLButtonElement>('#btn-copy-mistakes');
      if (btn) {
        btn.textContent = '✓ ミスノートをコピーしました！';
        window.setTimeout(() => {
          btn.textContent = '📋 ノートをコピー';
        }, 1800);
      }
    });
    this.root.querySelector('#btn-clear-mistakes')?.addEventListener('click', () => {
      audio.playClick();
      this.stats.mistakes = [];
      saveStats(this.stats);
      this.renderMistakeNotebookScreen();
      this.bindQuickAudioBtn();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-del-mistake]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const id = btn.dataset.delMistake!;
        this.stats.mistakes = this.stats.mistakes.filter((m) => m.id !== id);
        saveStats(this.stats);
        this.renderMistakeNotebookScreen();
        this.bindQuickAudioBtn();
      });
    });
  }

  // ===== STEP 49: ゴーストライバル対戦（GHOST DUEL MODE） =====
  private renderGhostDuelScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:#dc2626;">GHOST DUEL</span>
            <span class="screen-title">ゴーストライバル対戦（3連戦タイムバトル）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body">${renderGhostDuelLobbyHtml(this.stats)}</main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    const startGhost = (subject: SubjectId) => {
      const run = createGhostDuelRun(subject, this.stats);
      this.activeGhostRun = run;
      this.activeRevengePlan = null;
      this.activeCustomRun = null;
      const first = run.stages[0];
      if (first?.screenId) {
        this.navigate(first.screenId, { preserveRunContext: true });
      }
    };
    this.root.querySelector('#ghost-start-phys')?.addEventListener('click', () => startGhost('physics'));
    this.root.querySelector('#ghost-start-chem')?.addEventListener('click', () => startGhost('chemistry'));
  }

  private updateGhostBar(): void {
    const run = this.activeGhostRun;
    if (!run) return;
    const elapsedSec = (performance.now() - run.startTimeMs) / 1000;
    const playerPct = Math.min(100, Math.round((run.stepIndex / run.stages.length) * 100));
    const rivalPct = Math.min(100, Math.round((elapsedSec / run.rivalTotalSec) * 100));
    const pFill = this.root.querySelector<HTMLElement>('#ghost-fill-p');
    const rFill = this.root.querySelector<HTMLElement>('#ghost-fill-r');
    const timeEl = this.root.querySelector<HTMLElement>('#ghost-time-txt');
    if (pFill) pFill.style.width = `${playerPct}%`;
    if (rFill) rFill.style.width = `${rivalPct}%`;
    if (timeEl) timeEl.textContent = `${elapsedSec.toFixed(1)}s / 目標 ${run.rivalTotalSec.toFixed(1)}s`;
  }

  // ===== STEP 54: 実績・トロフィーコレクション（ACHIEVEMENTS） =====
  private renderAchievementsScreen(): void {
    evaluateNewTrophies(this.stats);
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <button class="btn-back" id="btn-go-mistakes">📓 ミスノート</button>
            <span class="pill-badge" style="background:#b45309;">ACHIEVEMENTS</span>
            <span class="screen-title">実績・トロフィーコレクション（全${TROPHY_DEFS.length}種）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body">${renderAchievementsBodyHtml(this.stats)}</main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#btn-go-mistakes')?.addEventListener('click', () => this.navigate('mistake_notebook'));
  }

  // ===== STEP 56: 物理×化学 融合ボス戦（CROSS-SUBJECT BOSS） =====
  private renderFusionBossScreen(): void {
    this.activeStageMeta = null;
    const boss = FUSION_BOSSES.find((b) => b.id === this.activeFusionBossId) ?? FUSION_BOSSES[0];
    const physCleared = PLAYABLE_PHYSICS_STAGES.filter((s) => this.stats.clearedStages.includes(s.id)).length;
    const chemCleared = PLAYABLE_CHEMISTRY_STAGES.filter((s) => this.stats.clearedStages.includes(s.id)).length;
    const formallyUnlocked = physCleared >= 1 && chemCleared >= 1;
    const dualBadgeEarned =
      this.stats.fusionBossCleared.includes('fusion_gas') &&
      this.stats.fusionBossCleared.includes('fusion_photo');

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:linear-gradient(90deg,#2563eb,#0d9488);">CROSS-SUBJECT BOSS</span>
            <span class="screen-title">物理×化学 融合ボス戦：${boss.title}</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          ${this.renderExamHallBarHtml()}
          <div class="tier-bar" style="justify-content:space-between;">
            <div class="btn-row">
              ${FUSION_BOSSES.map((b) => {
                const done = this.stats.fusionBossCleared.includes(b.id);
                const act = b.id === boss.id;
                return `
                  <button class="tier-btn ${act ? 'active kokkoritsu' : ''}" data-fusion-id="${b.id}">
                    ${done ? '✓ ' : '🔥 '}${b.code}：${b.title}
                  </button>
                `;
              }).join('')}
            </div>
            <span style="font-size:11.5px; font-weight:700; color:${dualBadgeEarned ? '#16a34a' : '#6d28d9'};">
              ${
                dualBadgeEarned
                  ? '🏅 物理×化学 融合マスターバッジ獲得済！'
                  : formallyUnlocked
                  ? '⚡ 基礎クリア済・正式解放（2戦制覇で融合バッジ獲得）'
                  : '🔓 体験挑戦モード（物理1面+化学1面クリアで正式解放）'
              }
            </span>
          </div>
          <div style="font-size:12.5px; font-weight:700; color:var(--ink-mid); padding:0 4px;">
            🎯 ${boss.mission} <span style="color:var(--phys-primary);">[${boss.formula}]</span>
          </div>
          <div class="stage-workspace">
            <div class="stage-canvas-wrap">
              <div class="stage-banner-toast" id="stage-toast"></div>
              <canvas id="stage-canvas"></canvas>
            </div>
            <div class="stage-controls-deck" id="stage-controls"></div>
          </div>
          ${renderConstantsDrawerHtml(this.constantsDrawerOpen)}
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelectorAll<HTMLButtonElement>('[data-fusion-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playClick();
        this.activeFusionBossId = btn.dataset.fusionId as FusionBossId;
        this.navigate('fusion_boss');
      });
    });
    this.bindConstantsDrawer();

    this.canvas = this.root.querySelector<HTMLCanvasElement>('#stage-canvas');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.toastEl = this.root.querySelector('#stage-toast');
    const controlsHost = this.root.querySelector<HTMLElement>('#stage-controls')!;

    this.activeStage = new FusionBossStage(boss.id);
    if (this.canvas) {
      this.activeStage.mount(this.canvas, controlsHost, {
        showToast: (text, kind, durationMs = 2200) => {
          this.showToast(text, kind, durationMs);
          if (kind === 'fail' || kind === 'info') {
            speakJapanese(text, this.stats.voiceTutorEnabled);
          }
        },
        onSolve: () => {
          this.openFusionQuizModal(boss.id);
        },
      });
      this.resizeCanvas();
      this.drawActiveCanvas();
    }
  }

  private openFusionQuizModal(bossId: FusionBossId): void {
    const boss = FUSION_BOSSES.find((b) => b.id === bossId);
    if (!boss) return;
    this.closeModal();
    this.quizOpen = true;
    const quiz = boss.quiz;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card quiz-card" style="border-color:#7c3aed;">
        <div class="modal-header">
          <h2>${quiz.title}</h2>
          <span class="quiz-tag" style="background:linear-gradient(90deg,#2563eb,#0d9488);">物理×化学 融合ボス</span>
        </div>
        <div class="quiz-question">${quiz.question}</div>
        <div class="quiz-choices">
          ${quiz.choices
            .map((c, idx) => `<button class="quiz-choice-btn" data-fq-idx="${idx}">${c}</button>`)
            .join('')}
        </div>
        <div id="fq-feedback"></div>
        <div class="modal-actions" id="fq-actions"></div>
      </div>
    `;
    document.body.appendChild(backdrop);
    this.modalEl = backdrop;

    const btns = Array.from(backdrop.querySelectorAll<HTMLButtonElement>('[data-fq-idx]'));
    const fb = backdrop.querySelector('#fq-feedback')!;
    const acts = backdrop.querySelector('#fq-actions')!;

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.fqIdx);
        const ok = chosen === quiz.correctIndex;
        this.stats.quizTotal += 1;
        btns.forEach((b, i) => {
          b.disabled = true;
          if (i === quiz.correctIndex) b.classList.add('correct');
          else if (i === chosen && !ok) b.classList.add('wrong');
        });
        if (ok) {
          this.stats.quizCorrect += 1;
          this.stats.comboStreak += 1;
          this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
          if (!this.stats.fusionBossCleared.includes(bossId)) {
            this.stats.fusionBossCleared.push(bossId);
          }
          audio.playStageClear();
          this.persistAndCheckTrophies();
          this.refreshStatsHud();
          const hasBoth =
            this.stats.fusionBossCleared.includes('fusion_gas') &&
            this.stats.fusionBossCleared.includes('fusion_photo');
          const badgeMsg = hasBoth
            ? '<div style="margin-top:6px; color:#6d28d9;">🏅 物理×化学 融合マスターバッジを獲得しました！</div>'
            : '<div style="margin-top:6px; color:#2563eb;">🔥 もう1体の融合ボスを撃破すると「物理×化学 融合マスターバッジ」解放！</div>';
          fb.innerHTML = `<div class="quiz-feedback correct">【融合ボス撃破！】 ${quiz.correctExplanation}${badgeMsg}</div>`;
          speakJapanese(quiz.correctExplanation, this.stats.voiceTutorEnabled);
          const otherBoss: FusionBossId = bossId === 'fusion_gas' ? 'fusion_photo' : 'fusion_gas';
          acts.innerHTML = `
            <button class="btn-secondary" id="fq-other">次の融合ボスへ →</button>
            <button class="btn-primary" id="fq-trophies" style="background:#7c3aed;">🏅 実績バッジを見る</button>
          `;
          acts.querySelector('#fq-other')?.addEventListener('click', () => {
            this.activeFusionBossId = otherBoss;
            this.navigate('fusion_boss');
          });
          acts.querySelector('#fq-trophies')?.addEventListener('click', () => this.navigate('achievements'));
        } else {
          this.stats.comboStreak = 0;
          this.recordMistake(bossId, boss.title, 'physics', 'quiz', quiz.wrongExplanation);
          audio.playQuizWrong();
          this.persistAndCheckTrophies();
          this.refreshStatsHud();
          fb.innerHTML = `<div class="quiz-feedback wrong">【不正解】 ${quiz.wrongExplanation}</div>`;
          speakJapanese(quiz.wrongExplanation, this.stats.voiceTutorEnabled);
          acts.innerHTML = `<button class="btn-primary" id="fq-retry">もう一度挑戦</button>`;
          acts.querySelector('#fq-retry')?.addEventListener('click', () => {
            audio.playClick();
            this.openFusionQuizModal(bossId);
          });
        }
      });
    });
  }

  // ===== STEP 57: 桁数・概算トレーニング（ESTIMATION RUSH 10s） =====
  private renderEstimationRushScreen(): void {
    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <span class="pill-badge" style="background:#ea580c;">ESTIMATION 10s</span>
            <span class="screen-title">桁数・概算トレーニング（共通テスト電卓なし即答）</span>
          </div>
          ${this.renderStatsHudHtml()}
        </header>
        <main class="screen-body" id="est-host"></main>
      </div>
    `;
    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    const host = this.root.querySelector<HTMLElement>('#est-host')!;
    this.activeEstCtrl = new EstimationRushController(host, {
      onFinish: (score, correct, total) => {
        this.stats.estimationBestScore = Math.max(this.stats.estimationBestScore, score);
        this.stats.quizTotal += total;
        this.stats.quizCorrect += correct;
        this.persistAndCheckTrophies();
        this.refreshStatsHud();
      },
      onMistake: (summary, subject) => {
        this.recordMistake('estimation_rush', '桁数・概算トレーニング', subject, 'quiz', summary);
      },
      onExplain: (text) => {
        speakJapanese(text, this.stats.voiceTutorEnabled);
      },
    });
  }

  // ===== STEP 65: 今日の合格おみくじ＆科学者名言ガチャ MODAL =====
  private openOmikujiGachaModal(dailyCompleted: boolean): void {
    this.closeModal();
    const today = getLocalDateKey();
    const { rank, card, isNew } = drawDailyOmikuji(this.stats.unlockedQuotes);
    if (isNew) {
      this.stats.unlockedQuotes.push(card.id);
    }
    this.stats.lastQuoteDate = today;
    this.stats.lastOmikujiRank = rank;
    this.persistAndCheckTrophies();
    audio.playStageClear();

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <h2>🎍 今日の合格おみくじ＆科学者名言ガチャ</h2>
          <span class="quiz-tag" style="background:#dc2626;">${isNew ? 'NEW CARD!' : '収集済'}</span>
        </div>
        <div class="omikuji-banner">
          <div style="font-size:12px; font-weight:700; color:var(--ink-muted);">
            ${dailyCompleted ? '🌅 朝練デイリー達成報酬！今日の受験運勢' : '🎴 今日の合格おみくじ＆名言プレビュー'}
          </div>
          <div class="omikuji-rank">${rank}</div>
        </div>
        <div class="quote-card-box">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong style="font-size:16px;">${card.icon} ${card.scientist}</strong>
            <span class="stage-code" style="background:#b45309;">${card.field}</span>
          </div>
          <div style="font-size:11px; color:var(--ink-muted); font-weight:700;">${card.era}</div>
          <div class="quote-text">${card.quote}</div>
          <div class="quote-tip">💡 今日の合格アドバイス：${card.studyTip}</div>
        </div>
        <div style="font-size:12px; font-weight:700; color:var(--ink-muted); text-align:center;">
          科学者名言コレクション：${this.stats.unlockedQuotes.length} / ${SCIENTIST_QUOTES.length} 枚
        </div>
        <div class="modal-actions">
          <button class="btn-secondary" id="omikuji-codex">🎴 名言コレクションを見る</button>
          <button class="btn-primary" id="omikuji-close">学習を続ける</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    this.modalEl = backdrop;
    speakJapanese(`${rank}！${card.scientist}の言葉。${card.quote} ${card.studyTip}`, this.stats.voiceTutorEnabled);

    backdrop.querySelector('#omikuji-codex')?.addEventListener('click', () => {
      this.codexFilter = 'quotes';
      this.navigate('codex');
    });
    backdrop.querySelector('#omikuji-close')?.addEventListener('click', () => {
      audio.playClick();
      this.closeModal();
      if (this.screen === 'title') {
        this.renderTitleScreen();
        this.bindQuickAudioBtn();
      }
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.closeModal();
      }
    });
  }

  // ===== STEP 45: 実験器具・安全操作チェック（LAB SAFETY GATE） =====
  private openLabSafetyGateModal(meta: StageMeta): void {
    this.closeModal();
    const q = getSafetyQuestionForStage(meta.id);
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card quiz-card" style="border-color:#0d9488;">
        <div class="modal-header">
          <h2>🥽 実験器具・安全操作チェック（LAB SAFETY GATE）</h2>
          <span class="quiz-tag" style="background:#0d9488;">入室審査</span>
        </div>
        <div style="font-size:12.5px; font-weight:700; color:var(--chem-primary);">テーマ：${q.title}</div>
        <div class="quiz-question">${q.prompt}</div>
        <div class="quiz-choices">
          ${q.choices
            .map((c, idx) => `<button class="quiz-choice-btn" data-safe-idx="${idx}">${c}</button>`)
            .join('')}
        </div>
        <div id="safe-feedback"></div>
        <div class="modal-actions" id="safe-actions"></div>
      </div>
    `;
    document.body.appendChild(backdrop);
    this.modalEl = backdrop;

    const btns = Array.from(backdrop.querySelectorAll<HTMLButtonElement>('[data-safe-idx]'));
    const fb = backdrop.querySelector('#safe-feedback')!;
    const acts = backdrop.querySelector('#safe-actions')!;

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.safeIdx);
        const ok = chosen === q.correctIndex;
        btns.forEach((b, i) => {
          b.disabled = true;
          if (i === q.correctIndex) b.classList.add('correct');
          else if (i === chosen && !ok) b.classList.add('wrong');
        });
        if (ok) {
          this.safetyPassedSession.add(meta.id);
          this.stats.safetyPasses += 1;
          this.persistAndCheckTrophies();
          audio.playQuizCorrect();
          fb.innerHTML = `<div class="quiz-feedback correct">✅ ${q.passMsg}</div>`;
          acts.innerHTML = `<button class="btn-primary" id="safe-enter" style="background:#0d9488;">実験室へ入る →</button>`;
          acts.querySelector('#safe-enter')?.addEventListener('click', () => {
            audio.playClick();
            this.closeModal();
          });
        } else {
          audio.playSpark();
          this.recordMistake(meta.id, `${meta.title}（安全チェック）`, 'chemistry', 'gimmick', q.failMsg);
          fb.innerHTML = `<div class="quiz-feedback wrong">${q.failMsg}</div>`;
          acts.innerHTML = `<button class="btn-primary" id="safe-retry" style="background:#dc2626;">もう一度安全確認する</button>`;
          acts.querySelector('#safe-retry')?.addEventListener('click', () => {
            audio.playClick();
            this.openLabSafetyGateModal(meta);
          });
        }
      });
    });
  }

  // ===== STAGE PLAY SCREEN =====
  private renderStageScreen(screen: ScreenId): void {
    const stageId = screen.replace('stage_', '');
    const meta = getStageById(stageId);
    if (!meta) {
      this.navigate('map_physics');
      return;
    }
    this.activeStageMeta = meta;
    const isChem = meta.subject === 'chemistry';
    const isStarred = this.stats.bookmarkedStages.includes(meta.id);

    const revengeItem = this.activeRevengePlan?.items[this.revengeStepIndex];
    const isRevengeActive = Boolean(revengeItem && revengeItem.stage.id === stageId);
    const isCustomActive = Boolean(this.activeCustomRun && this.activeCustomRun.stageId === stageId);
    const isGhostActive = Boolean(
      this.activeGhostRun && this.activeGhostRun.stages[this.activeGhostRun.stepIndex]?.id === stageId
    );
    const activeParams = isRevengeActive
      ? revengeItem?.customParams
      : isCustomActive
      ? this.activeCustomRun?.params
      : undefined;

    const modeBadgeHtml = isGhostActive
      ? `<span class="revenge-banner-pill" style="background:#dc2626;">👻 ゴースト対戦 [${this.activeGhostRun!.stepIndex + 1}/3]</span>`
      : isRevengeActive
      ? `<span class="revenge-banner-pill">🤖 弱点リベンジAI [${this.revengeStepIndex + 1}/3]</span>`
      : isCustomActive
      ? `<span class="revenge-banner-pill" style="background:#0d9488;">🧪 ${this.activeCustomRun!.label}</span>`
      : '';

    const ghostBarHtml = isGhostActive
      ? `
        <div class="ghost-bar-wrap">
          <div class="ghost-bar-row">
            <span>🏃 あなた (${this.activeGhostRun!.stepIndex}/3)</span>
            <div class="ghost-track"><div class="ghost-fill-p" id="ghost-fill-p" style="width:${Math.round((this.activeGhostRun!.stepIndex / 3) * 100)}%;"></div></div>
            <span id="ghost-time-txt">0.0s / 目標 ${this.activeGhostRun!.rivalTotalSec.toFixed(1)}s</span>
          </div>
          <div class="ghost-bar-row">
            <span>👻 ${this.activeGhostRun!.rivalName}</span>
            <div class="ghost-track"><div class="ghost-fill-r" id="ghost-fill-r" style="width:0%;"></div></div>
          </div>
        </div>
      `
      : '';

    this.root.innerHTML = `
      <div class="frame-shell">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn-back" id="btn-back-title">← タイトルへ戻る</button>
            <button class="btn-back" id="btn-back-map">${isCustomActive ? 'カスタムラボ' : 'マップ'}</button>
            ${modeBadgeHtml}
            <span class="pill-badge ${isChem ? 'chem' : 'phys'}">${meta.code}</span>
            <span class="screen-title">${meta.area}：${meta.title}</span>
            <button class="btn-star ${isStarred ? 'starred' : ''}" id="btn-stage-star" title="あとで復習ピン留め">${isStarred ? '★ ピン留め済' : '☆ ピン留め'}</button>
            <button class="btn-star" id="btn-stage-share-url" title="友達に挑戦状URLをコピー">🔗 挑戦状URL</button>
          </div>
          ${this.renderStatsHudHtml()}
        </header>

        <main class="screen-body">
          ${this.renderExamHallBarHtml()}
          ${ghostBarHtml}
          <div class="stage-workspace">
            <div class="stage-canvas-wrap">
              <div class="stage-banner-toast" id="stage-toast"></div>
              <canvas id="stage-canvas"></canvas>
            </div>
            <div class="stage-controls-deck" id="stage-controls"></div>
          </div>
          ${renderConstantsDrawerHtml(this.constantsDrawerOpen)}
        </main>
      </div>
    `;

    this.root.querySelector('#btn-back-title')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('#btn-back-map')?.addEventListener('click', () => {
      this.navigate(isCustomActive ? 'custom_lab' : isChem ? 'map_chemistry' : 'map_physics');
    });
    this.root.querySelector('#btn-stage-star')?.addEventListener('click', () => {
      this.toggleBookmark(meta.id);
      const starBtn = this.root.querySelector<HTMLButtonElement>('#btn-stage-star');
      const nowStar = this.stats.bookmarkedStages.includes(meta.id);
      if (starBtn) {
        starBtn.classList.toggle('starred', nowStar);
        starBtn.textContent = nowStar ? '★ ピン留め済' : '☆ ピン留め';
      }
    });
    this.root.querySelector('#btn-stage-share-url')?.addEventListener('click', () => {
      this.shareChallengeUrl(meta);
    });
    this.bindConstantsDrawer();

    this.canvas = this.root.querySelector<HTMLCanvasElement>('#stage-canvas');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.toastEl = this.root.querySelector('#stage-toast');
    const controlsHost = this.root.querySelector<HTMLElement>('#stage-controls')!;

    this.activeStage = this.createStageInstance(stageId, activeParams);
    if (this.canvas && this.activeStage) {
      this.activeStage.mount(this.canvas, controlsHost, {
        showToast: (text, kind, durationMs = 2000) => {
          if (kind === 'fail') {
            this.stats.stageFails[meta.id] = (this.stats.stageFails[meta.id] ?? 0) + 1;
            this.recordMistake(meta.id, meta.title, meta.subject, 'gimmick', text);
          }
          this.showToast(text, kind, durationMs);
          if (kind === 'fail' || kind === 'info') {
            speakJapanese(text, this.stats.voiceTutorEnabled);
          }
        },
        onBonus: (kind, _label) => {
          if (kind === 'slowmo') this.stats.slowMoBonuses += 1;
          else if (kind === 'isomer') this.stats.isomerSolved += 1;
          else if (kind === 'diprotic') this.stats.diproticSolved += 1;
          else if (kind === 'decay') this.stats.decayComboSolved += 1;
          this.stats.comboStreak += 1;
          this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
          this.persistAndCheckTrophies();
          this.refreshStatsHud();
        },
        onSolve: (opts) => {
          const count = this.stagePlayCounts[meta.id] ?? 0;
          this.stagePlayCounts[meta.id] = count + 1;
          const picked = pickQuizForStage(meta, this.stats.difficultyTier, count);
          if (picked) {
            const q: QuizQuestion = opts?.customQuizQuestion
              ? { ...picked.quiz, question: opts.customQuizQuestion }
              : picked.quiz;
            this.openQuizModal(meta, q, Boolean(opts?.peekCanvas), picked.poolIndex);
          }
        },
      });
      this.resizeCanvas();
      this.drawActiveCanvas();
      if (isGhostActive) {
        this.updateGhostBar();
      }
      if (isRevengeActive && revengeItem) {
        this.showToast(`🤖 リベンジ ${this.revengeStepIndex + 1}/3：${revengeItem.remixNote}`, 'info', 2600);
      } else if (isCustomActive) {
        this.showToast(`🧪 カスタム設定で起動中！`, 'info', 2200);
      } else if (
        this.stats.labSafetyEnabled &&
        CHEM_BOSS_STAGE_IDS.has(meta.id) &&
        !this.safetyPassedSession.has(meta.id)
      ) {
        this.openLabSafetyGateModal(meta);
      }
    }
  }

  private createStageInstance(stageId: string, customParams?: CustomStageParams): PhysicsStage {
    switch (stageId) {
      case 'physics_1':
        return new Stage1Projectile(customParams);
      case 'physics_2':
        return new Stage2Moment(customParams);
      case 'physics_3':
        return new Stage3Momentum();
      case 'physics_4':
        return new Stage4OrbitSHM();
      case 'physics_5':
        return new Stage5Thermo();
      case 'physics_6':
        return new Stage6WaveInterference();
      case 'physics_7':
        return new Stage7OpticsYoung();
      case 'physics_8':
        return new Stage8Capacitor(customParams);
      case 'physics_9':
        return new Stage9DCKirchhoff(customParams);
      case 'physics_10':
        return new Stage10LorentzInduction();
      case 'physics_11':
        return new Stage11ACRLC();
      case 'physics_12':
        return new Stage12Atomic();
      case 'chem_1':
        return new StageChem1Titration(customParams);
      case 'chem_2':
        return new StageChem2Crystal();
      case 'chem_3':
        return new StageChem3Enthalpy();
      case 'chem_4':
        return new StageChem4EquilibriumElectro();
      case 'chem_5':
        return new StageChem5MetalIons();
      case 'chem_6':
        return new StageChem6GasLab();
      case 'chem_7':
        return new StageChem7OrganicCraft();
      case 'chem_8':
        return new StageChem8AromaticSep();
      case 'chem_9':
        return new StageChem9Polymer();
      default:
        return new Stage1Projectile(customParams);
    }
  }

  private showToast(text: string, kind: 'fail' | 'success' | 'info', durationMs = 2000): void {
    if (!this.toastEl) return;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastEl.textContent = text;
    this.toastEl.className = `stage-banner-toast ${kind} show`;
    this.toastTimer = window.setTimeout(() => {
      this.toastEl?.classList.remove('show');
    }, durationMs);
  }

  // ===== STEP 3 + 42-QUESTION POOL + BOOKMARK + VOICE TUTOR + MARK-SHEET + CHALLENGE URL: 立式・確認クイズ MODAL =====
  private openQuizModal(
    meta: StageMeta,
    quiz: QuizQuestion,
    peekCanvas = false,
    poolIndex: 1 | 2 = 1
  ): void {
    this.closeModal();
    this.quizOpen = true;
    const isStarred = this.stats.bookmarkedStages.includes(meta.id);
    const poolLabel = poolIndex === 2 ? 'Q2: ひっかけ＆実験考察' : 'Q1: 標準立式・計算';
    const useMarkSheet = this.stats.markSheetMode;
    const markQ = getMarkSheetForStage(meta.id);
    const markAnswers: string[] = markQ.slots.map(() => '');

    const backdrop = document.createElement('div');
    backdrop.className = `modal-backdrop ${peekCanvas ? 'transparent-peek' : ''}`;

    const renderMarkSheetBody = () => {
      const preview = markQ.slots
        .map((s, idx) => `[${s.label}: ${markAnswers[idx] || '？'}]`)
        .join(' ');
      const rowsHtml = markQ.slots
        .map((slot, sIdx) => {
          const tokens = slot.allowSign
            ? ['+', '-', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
            : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
          return `
            <div class="marksheet-row">
              <span class="marksheet-slot-label">${slot.label}</span>
              ${tokens
                .map(
                  (tok) =>
                    `<button type="button" class="mark-bubble ${
                      markAnswers[sIdx] === tok ? 'filled' : ''
                    }" data-ms-slot="${sIdx}" data-ms-val="${tok}">${tok}</button>`
                )
                .join('')}
            </div>
          `;
        })
        .join('');
      return `
        <div class="marksheet-wrap" id="marksheet-wrap">
          <div style="font-size:12px; font-weight:700; color:#b45309;">📝 共通テスト・マークシート入力モード（符号・桁ズレ注意！）</div>
          <div class="marksheet-preview" id="ms-preview">${markQ.templateDisplay} ⇒ ${preview}</div>
          <div class="marksheet-rows">${rowsHtml}</div>
          <button type="button" class="btn-primary" id="ms-submit-btn" style="background:#0f172a;">マーク解答を提出する</button>
        </div>
      `;
    };

    backdrop.innerHTML = `
      <div class="modal-card quiz-card">
        <div class="modal-header">
          <h2>${useMarkSheet ? `マークシート演習：${meta.title}` : quiz.title}</h2>
          <div class="btn-row">
            <button class="btn-star ${this.stats.voiceTutorEnabled ? 'starred' : ''}" id="quiz-voice-btn" title="音声ガイド＆耳学習モード">🎙 ${this.stats.voiceTutorEnabled ? '読上ON' : '読上OFF'}</button>
            <button class="btn-star ${useMarkSheet ? 'starred' : ''}" id="quiz-ms-toggle" title="共通テスト・マークシート入力切替">📝 ${useMarkSheet ? '4択へ' : 'マーク式'}</button>
            <button class="btn-star" id="quiz-share-btn" title="友達に挑戦状URLを送る">🔗 挑戦状</button>
            <button class="btn-star ${isStarred ? 'starred' : ''}" id="quiz-star-btn">${isStarred ? '★' : '☆'}</button>
            <span class="quiz-tag">${poolLabel}</span>
          </div>
        </div>
        <div class="quiz-question">${useMarkSheet ? markQ.prompt : quiz.question}</div>
        ${
          useMarkSheet
            ? renderMarkSheetBody()
            : `<div class="quiz-choices" id="quiz-choices">
                ${quiz.choices
                  .map((c, idx) => `<button class="quiz-choice-btn" data-idx="${idx}">${c}</button>`)
                  .join('')}
              </div>`
        }
        <div id="quiz-feedback-slot"></div>
        <div class="modal-actions" id="quiz-actions"></div>
      </div>
    `;

    document.body.appendChild(backdrop);
    this.modalEl = backdrop;

    backdrop.querySelector('#quiz-star-btn')?.addEventListener('click', () => {
      this.toggleBookmark(meta.id);
      const b = backdrop.querySelector<HTMLButtonElement>('#quiz-star-btn');
      const nowStar = this.stats.bookmarkedStages.includes(meta.id);
      if (b) {
        b.classList.toggle('starred', nowStar);
        b.textContent = nowStar ? '★' : '☆';
      }
    });

    backdrop.querySelector('#quiz-voice-btn')?.addEventListener('click', () => {
      this.stats.voiceTutorEnabled = !this.stats.voiceTutorEnabled;
      saveStats(this.stats);
      audio.playClick();
      const b = backdrop.querySelector<HTMLButtonElement>('#quiz-voice-btn');
      if (b) {
        b.classList.toggle('starred', this.stats.voiceTutorEnabled);
        b.textContent = `🎙 ${this.stats.voiceTutorEnabled ? '読上ON' : '読上OFF'}`;
      }
      if (!this.stats.voiceTutorEnabled) {
        stopSpeaking();
      } else {
        speakJapanese(useMarkSheet ? markQ.prompt : quiz.question, true);
      }
    });

    backdrop.querySelector('#quiz-ms-toggle')?.addEventListener('click', () => {
      this.stats.markSheetMode = !this.stats.markSheetMode;
      saveStats(this.stats);
      audio.playClick();
      this.openQuizModal(meta, quiz, peekCanvas, poolIndex);
    });

    backdrop.querySelector('#quiz-share-btn')?.addEventListener('click', () => {
      this.shareChallengeUrl(meta, poolIndex);
      const b = backdrop.querySelector<HTMLButtonElement>('#quiz-share-btn');
      if (b) {
        b.textContent = '✓ URLコピー済';
        window.setTimeout(() => {
          b.textContent = '🔗 挑戦状';
        }, 1600);
      }
    });

    const feedbackSlot = backdrop.querySelector('#quiz-feedback-slot')!;
    const actionsSlot = backdrop.querySelector('#quiz-actions')!;

    const finalizeAnswer = (isCorrect: boolean, explainText: string) => {
      let newlyUnlockedCodex = false;
      let dailyUpdated = false;
      const wasDailyComplete =
        this.stats.dailyToday.date === getLocalDateKey() &&
        this.stats.dailyToday.physics &&
        this.stats.dailyToday.chemistry;

      this.stats.quizTotal += 1;
      if (isCorrect) {
        this.stats.quizCorrect += 1;
        this.stats.comboStreak += 1;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.comboStreak);
        if (!this.stats.clearedStages.includes(meta.id)) {
          this.stats.clearedStages.push(meta.id);
          newlyUnlockedCodex = true;
        }
        dailyUpdated = markDailyStageCompleted(this.stats, meta.id);
        audio.playStageClear();
      } else {
        this.stats.comboStreak = 0;
        this.stats.stageQuizWrongs[meta.id] = (this.stats.stageQuizWrongs[meta.id] ?? 0) + 1;
        this.recordMistake(meta.id, meta.title, meta.subject, 'quiz', explainText);
        audio.playQuizWrong();
      }
      this.persistAndCheckTrophies();
      this.refreshStatsHud();

      const nowDailyComplete =
        this.stats.dailyToday.date === getLocalDateKey() &&
        this.stats.dailyToday.physics &&
        this.stats.dailyToday.chemistry;
      const justCompletedDaily = !wasDailyComplete && nowDailyComplete;

      const codexNotice = newlyUnlockedCodex
        ? '<div style="margin-top:6px; color:#1d4ed8;">📖 公式・反応式図鑑（LAW CODEX）に新しいカードが登録されました！</div>'
        : '';
      const dailyNotice = justCompletedDaily
        ? '<div style="margin-top:4px; color:#dc2626;">🎍 朝練デイリー両方達成！合格おみくじ＆科学者名言ガチャが引けます！</div>'
        : dailyUpdated
        ? '<div style="margin-top:4px; color:#ea580c;">🌅 本日の朝練デイリーチャレンジを1件達成しました！</div>'
        : '';

      feedbackSlot.innerHTML = `
        <div class="quiz-feedback ${isCorrect ? 'correct' : 'wrong'}">
          ${isCorrect ? '【クリアバッジ獲得！】' : '【不正解（ミスノートに記録）】'} ${explainText}${codexNotice}${dailyNotice}
        </div>
      `;

      // Step 58: Automatically read 1-line explanation aloud when Voice Tutor is enabled
      speakJapanese(explainText, this.stats.voiceTutorEnabled);

      if (isCorrect) {
        // Ghost Duel progression (Step 49)
        const isGhost = Boolean(
          this.activeGhostRun &&
            this.activeGhostRun.stages[this.activeGhostRun.stepIndex]?.id === meta.id
        );
        if (isGhost && this.activeGhostRun) {
          const nextIdx = this.activeGhostRun.stepIndex + 1;
          const hasMore = nextIdx < this.activeGhostRun.stages.length;
          if (!hasMore) {
            const elapsedSec = Number(
              ((performance.now() - this.activeGhostRun.startTimeMs) / 1000).toFixed(1)
            );
            const won = elapsedSec <= this.activeGhostRun.rivalTotalSec;
            const subj = this.activeGhostRun.subject;
            if (won) this.stats.ghostWins += 1;
            const prevPb = this.stats.ghostBestTimeSec[subj];
            if (!prevPb || elapsedSec < prevPb) {
              this.stats.ghostBestTimeSec[subj] = elapsedSec;
            }
            this.persistAndCheckTrophies();
            actionsSlot.innerHTML = `<button class="btn-primary" id="quiz-btn-ghost-finish" style="background:#dc2626;">👻 ゴースト対戦結果を見る (${elapsedSec.toFixed(1)}s) →</button>`;
            actionsSlot.querySelector('#quiz-btn-ghost-finish')?.addEventListener('click', () => {
              this.lastRunSummary = {
                mode: 'ghost',
                ghostSubject: subj,
                ghostPlayerSec: elapsedSec,
                ghostRivalSec: this.activeGhostRun?.rivalTotalSec ?? 75,
                ghostWon: won,
              };
              this.activeGhostRun = null;
              this.navigate('rank_card');
            });
          } else {
            actionsSlot.innerHTML = `<button class="btn-primary" id="quiz-btn-ghost-next" style="background:#dc2626;">👻 次のゴースト戦へ (${nextIdx + 1}/3) →</button>`;
            actionsSlot.querySelector('#quiz-btn-ghost-next')?.addEventListener('click', () => {
              if (!this.activeGhostRun) return;
              this.activeGhostRun.stepIndex = nextIdx;
              const nextStage = this.activeGhostRun.stages[nextIdx];
              if (nextStage?.screenId) {
                this.navigate(nextStage.screenId, { preserveRunContext: true });
              }
            });
          }
          return;
        }

        const isRevenge = Boolean(
          this.activeRevengePlan &&
            this.activeRevengePlan.items[this.revengeStepIndex]?.stage.id === meta.id
        );

        if (isRevenge && this.activeRevengePlan) {
          const nextIdx = this.revengeStepIndex + 1;
          const hasMore = nextIdx < this.activeRevengePlan.items.length;
          if (!hasMore) {
            this.stats.revengeClears += 1;
            this.persistAndCheckTrophies();
          }
          actionsSlot.innerHTML = hasMore
            ? `<button class="btn-primary" id="quiz-btn-rv-next" style="background:#7c3aed;">🤖 次のリベンジステージへ (${nextIdx + 1}/3) →</button>`
            : `<button class="btn-primary" id="quiz-btn-rv-finish" style="background:#7c3aed;">🏆 リベンジ完了！戦績カードを見る →</button>`;

          actionsSlot.querySelector('#quiz-btn-rv-next')?.addEventListener('click', () => {
            this.revengeStepIndex = nextIdx;
            const nextItem = this.activeRevengePlan?.items[nextIdx];
            if (nextItem?.stage.screenId) {
              this.navigate(nextItem.stage.screenId, { preserveRunContext: true });
            }
          });
          actionsSlot.querySelector('#quiz-btn-rv-finish')?.addEventListener('click', () => {
            const titles = this.activeRevengePlan?.items.map((it) => it.stage.title) ?? [];
            this.lastRunSummary = { mode: 'revenge', revengeStages: titles, revengeCleared: titles.length };
            this.activeRevengePlan = null;
            this.navigate('rank_card');
          });
          return;
        }

        const list =
          meta.subject === 'chemistry' ? PLAYABLE_CHEMISTRY_STAGES : PLAYABLE_PHYSICS_STAGES;
        const curIdx = list.findIndex((s) => s.id === meta.id);
        const nextStage = curIdx >= 0 ? list[curIdx + 1] : undefined;
        const mapScreen: ScreenId = meta.subject === 'chemistry' ? 'map_chemistry' : 'map_physics';
        actionsSlot.innerHTML = `
          ${
            justCompletedDaily
              ? `<button class="btn-primary" id="quiz-btn-omikuji" style="background:#dc2626;">🎍 合格おみくじを引く！</button>`
              : ''
          }
          <button class="btn-secondary" id="quiz-btn-codex">📖 図鑑を見る</button>
          <button class="btn-secondary" id="quiz-btn-map">ステージマップへ</button>
          ${
            nextStage?.screenId
              ? `<button class="btn-primary" id="quiz-btn-next">次のステージへ →</button>`
              : `<button class="btn-primary" id="quiz-btn-rank">🏆 戦績カードを見る</button>`
          }
        `;
        actionsSlot.querySelector('#quiz-btn-omikuji')?.addEventListener('click', () => {
          audio.playClick();
          this.openOmikujiGachaModal(true);
        });
        actionsSlot.querySelector('#quiz-btn-codex')?.addEventListener('click', () => this.navigate('codex'));
        actionsSlot.querySelector('#quiz-btn-map')?.addEventListener('click', () => this.navigate(mapScreen));
        actionsSlot.querySelector('#quiz-btn-next')?.addEventListener('click', () => {
          if (nextStage?.screenId) this.navigate(nextStage.screenId);
        });
        actionsSlot.querySelector('#quiz-btn-rank')?.addEventListener('click', () => {
          this.lastRunSummary = { mode: 'overview' };
          this.navigate('rank_card');
        });
      } else {
        actionsSlot.innerHTML = `
          <button class="btn-secondary" id="quiz-btn-retry-quiz">もう一度クイズに答える</button>
          <button class="btn-primary" id="quiz-btn-close">ステージへ戻る</button>
        `;
        actionsSlot.querySelector('#quiz-btn-retry-quiz')?.addEventListener('click', () => {
          audio.playClick();
          this.openQuizModal(meta, quiz, peekCanvas, poolIndex);
        });
        actionsSlot.querySelector('#quiz-btn-close')?.addEventListener('click', () => {
          audio.playClick();
          this.closeModal();
        });
      }
    };

    if (useMarkSheet) {
      const bubbles = Array.from(backdrop.querySelectorAll<HTMLButtonElement>('.mark-bubble'));
      const previewEl = backdrop.querySelector<HTMLElement>('#ms-preview');
      const submitBtn = backdrop.querySelector<HTMLButtonElement>('#ms-submit-btn');

      bubbles.forEach((b) => {
        b.addEventListener('click', () => {
          audio.playTick();
          const sIdx = Number(b.dataset.msSlot);
          const val = b.dataset.msVal ?? '';
          markAnswers[sIdx] = val;
          bubbles
            .filter((other) => Number(other.dataset.msSlot) === sIdx)
            .forEach((other) => other.classList.toggle('filled', other.dataset.msVal === val));
          if (previewEl) {
            const p = markQ.slots
              .map((s, idx) => `[${s.label}: ${markAnswers[idx] || '？'}]`)
              .join(' ');
            previewEl.textContent = `${markQ.templateDisplay} ⇒ ${p}`;
          }
        });
      });

      submitBtn?.addEventListener('click', () => {
        if (markAnswers.some((a) => !a)) {
          audio.playQuizWrong();
          feedbackSlot.innerHTML = `<div class="quiz-feedback wrong">⚠ すべてのマーク欄（${markQ.slots
            .map((s) => s.label)
            .join('・')}）を塗りつぶしてください！</div>`;
          return;
        }
        bubbles.forEach((b) => (b.disabled = true));
        submitBtn.disabled = true;
        const ok = markQ.slots.every((slot, idx) => markAnswers[idx] === slot.expected);
        const explanation = ok
          ? markQ.explanation
          : `${diagnoseMarkSheetMistake(markQ.slots, markAnswers)} ${markQ.explanation}`;
        finalizeAnswer(ok, explanation);
      });
    } else {
      const choiceBtns = Array.from(backdrop.querySelectorAll<HTMLButtonElement>('.quiz-choice-btn'));
      choiceBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = Number(btn.dataset.idx);
          const isCorrect = chosen === quiz.correctIndex;
          choiceBtns.forEach((b, idx) => {
            b.disabled = true;
            if (idx === quiz.correctIndex) b.classList.add('correct');
            else if (idx === chosen && !isCorrect) b.classList.add('wrong');
          });
          finalizeAnswer(isCorrect, isCorrect ? quiz.correctExplanation : quiz.wrongExplanation);
        });
      });
    }
  }

  // ===== 単元マップ MODAL =====
  private openUnitMapModal(): void {
    this.closeModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    const physList = PHYSICS_AREAS.map((a) => {
      const stages = STAGES.filter((s) => s.subject === 'physics' && s.area === a.name);
      const cleared = stages.filter((s) => this.stats.clearedStages.includes(s.id)).length;
      const playableCount = stages.filter((s) => s.playable).length;
      return `
        <div class="unit-item">
          <span>${a.name}（${a.description}）</span>
          <span style="color:${playableCount > 0 ? '#2563eb' : '#64748b'}; white-space:nowrap;">
            ${playableCount > 0 ? `${cleared}/${playableCount} クリア` : '準備中'}
          </span>
        </div>
      `;
    }).join('');

    const chemList = CHEMISTRY_AREAS.map((a) => {
      const stages = STAGES.filter((s) => s.subject === 'chemistry' && s.area === a.name);
      const cleared = stages.filter((s) => this.stats.clearedStages.includes(s.id)).length;
      const playableCount = stages.filter((s) => s.playable).length;
      return `
        <div class="unit-item">
          <span>${a.name}（${a.description}）</span>
          <span style="color:${playableCount > 0 ? '#0d9488' : '#64748b'}; white-space:nowrap;">
            ${playableCount > 0 ? `${cleared}/${playableCount} クリア` : '準備中'}
          </span>
        </div>
      `;
    }).join('');

    backdrop.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <h2>単元マップ（新課程完全対応）</h2>
          <button class="btn-secondary" id="modal-close">閉じる</button>
        </div>
        <div class="unit-map-cols">
          <div class="unit-col phys">
            <h3 style="color:#1d4ed8;">PHYSICS（物理 5分野）</h3>
            ${physList}
          </div>
          <div class="unit-col chem">
            <h3 style="color:#0f766e;">CHEMISTRY（化学 4分野）</h3>
            ${chemList}
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn-primary" id="unit-go-phys">物理ルートへ進む</button>
          <button class="btn-primary" id="unit-go-chem" style="background:#0d9488;">化学ルートへ進む</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    this.modalEl = backdrop;

    backdrop.querySelector('#modal-close')?.addEventListener('click', () => {
      audio.playClick();
      this.closeModal();
    });
    backdrop.querySelector('#unit-go-phys')?.addEventListener('click', () => {
      this.navigate('map_physics');
    });
    backdrop.querySelector('#unit-go-chem')?.addEventListener('click', () => {
      this.navigate('map_chemistry');
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal();
    });
  }

  // ===== 戦績・設定・アクセシビリティ・セーブ復元 MODAL (Steps 45, 50, 52, 55) =====
  private openStatsModal(): void {
    this.closeModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const acc = getAccuracyRate(this.stats);
    const bgmLabel = audio.getBgmMode() === 'energetic' ? '⚡ ボス・アタック調' : '🎧 ローファイ集中調';

    backdrop.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <h2>⚙ 戦績・設定・アクセシビリティ・セーブ管理</h2>
          <button class="btn-secondary" id="modal-close">閉じる</button>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="label">クリア済みステージ</div>
            <div class="value">${this.stats.clearedStages.length} / ${PLAYABLE_STAGES.length}</div>
          </div>
          <div class="stat-card">
            <div class="label">現在 / 最大コンボ</div>
            <div class="value" style="color:#ea580c;">${this.stats.comboStreak} / ${this.stats.maxCombo}</div>
          </div>
          <div class="stat-card">
            <div class="label">クイズ正解率</div>
            <div class="value" style="color:#0d9488;">${acc}%</div>
          </div>
        </div>

        <div class="setting-row">
          <span><strong>🎵 適応型ラボBGM</strong>（現在: ${bgmLabel}）</span>
          <div class="btn-row">
            <input type="range" class="cyber-slider" id="set-bgm-vol" min="0" max="1" step="0.05" value="${this.stats.bgmVolume}" style="width:100px;" />
            <button class="btn-secondary ${this.stats.bgmEnabled ? 'active' : ''}" id="set-bgm-toggle">${this.stats.bgmEnabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        <div class="setting-row">
          <span><strong>🔊 効果音（SFX）</strong></span>
          <div class="btn-row">
            <input type="range" class="cyber-slider" id="set-sfx-vol" min="0" max="1" step="0.05" value="${this.stats.sfxVolume}" style="width:100px;" />
            <button class="btn-secondary ${this.stats.sfxEnabled ? 'active' : ''}" id="set-sfx-toggle">${this.stats.sfxEnabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        <div class="setting-row">
          <span><strong>🌙 深夜勉強ダークモード ＆ 色覚サポート</strong></span>
          <div class="btn-row">
            <button class="btn-secondary ${this.stats.nightMode ? 'active' : ''}" id="set-night-toggle">🌙 ダーク: ${this.stats.nightMode ? 'ON' : 'OFF'}</button>
            <button class="btn-secondary ${this.stats.colorSafeMode ? 'active' : ''}" id="set-colorsafe-toggle">👁 色覚ラベル: ${this.stats.colorSafeMode ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        <div class="setting-row">
          <span><strong>🥽 化学ボス前の安全操作チェック（Lab Safety Gate）</strong></span>
          <button class="btn-secondary ${this.stats.labSafetyEnabled ? 'active' : ''}" id="set-safety-toggle">${this.stats.labSafetyEnabled ? 'ON（有効）' : 'OFF'}</button>
        </div>

        <div class="setting-row">
          <span><strong>🎙 音声ガイド＆耳学習モード（Voice Tutor）</strong>${
            isSpeechSupported() ? '' : ' <small style="color:#dc2626;">(非対応ブラウザ)</small>'
          }</span>
          <button class="btn-secondary ${this.stats.voiceTutorEnabled ? 'active' : ''}" id="set-voice-toggle">${
            this.stats.voiceTutorEnabled ? 'ON（自動読上）' : 'OFF'
          }</button>
        </div>

        <div class="setting-row">
          <span><strong>⏱ 本番プレッシャー演習（Exam Hall Mode：環境音＆残り5分警告）</strong></span>
          <button class="btn-secondary ${this.stats.examHallMode ? 'active' : ''}" id="set-examhall-toggle">${
            this.stats.examHallMode ? 'ON（本番緊張）' : 'OFF'
          }</button>
        </div>

        <div class="setting-row">
          <span><strong>📝 共通テスト・マークシート入力モード（ア・イ・ウ）</strong></span>
          <button class="btn-secondary ${this.stats.markSheetMode ? 'active' : ''}" id="set-marksheet-toggle">${
            this.stats.markSheetMode ? 'ON（マーク式）' : 'OFF（4択）'
          }</button>
        </div>

        <div class="setting-row">
          <span><strong>📱 電車内・片手操作モード（One-Handed Mobile Layout）</strong></span>
          <button class="btn-secondary ${this.stats.oneHandedMode ? 'active' : ''}" id="set-onehanded-toggle">${
            this.stats.oneHandedMode ? 'ON（下部操作）' : 'OFF（標準）'
          }</button>
        </div>

        <div class="setting-row">
          <span><strong>📅 目標入試日（カウントダウン・自動ノルマ）</strong></span>
          <input type="date" id="set-exam-date" class="countdown-date-input" value="${computeCountdownPlan(this.stats).examDate}" />
        </div>

        <div class="setting-row" style="flex-direction:column; align-items:stretch; gap:8px;">
          <div class="proof-top-bar">
            <strong>💾 セーブデータ書き出し・復元（JSON / テキストコード）</strong>
            <div class="btn-row">
              <button class="btn-secondary" id="set-export-code" style="font-size:12px;">📋 コードをコピー</button>
              <button class="btn-secondary" id="set-export-json" style="font-size:12px;">⬇ JSON保存</button>
            </div>
          </div>
          <div class="btn-row">
            <input type="text" id="set-import-input" class="custom-code-box" style="flex:1; padding:6px 10px; font-size:12px;" placeholder="LBSAVE1-... または JSON を貼り付けて復元" />
            <button class="btn-primary" id="set-import-btn" style="font-size:12px;">📥 復元する</button>
          </div>
          <div id="set-import-msg" style="font-size:11.5px; font-weight:700; color:#0d9488; min-height:14px;"></div>
        </div>

        <div class="modal-actions" style="justify-content:space-between;">
          <button class="btn-danger" id="set-reset-stats">戦績をリセット</button>
          <div class="btn-row">
            <button class="btn-secondary" id="set-open-unit-map">単元マップ</button>
            <button class="btn-secondary" id="set-open-ghost">👻 ゴースト対戦</button>
            <button class="btn-secondary" id="set-open-trophies">🏅 実績</button>
            <button class="btn-secondary" id="set-open-custom">🧪 カスタムラボ</button>
            <button class="btn-secondary" id="set-open-rank-card">🏆 戦績カード</button>
            <button class="btn-primary" id="modal-ok">完了</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    this.modalEl = backdrop;

    const applyAudio = () => {
      audio.configure({
        bgmEnabled: this.stats.bgmEnabled,
        sfxEnabled: this.stats.sfxEnabled,
        bgmVolume: this.stats.bgmVolume,
        sfxVolume: this.stats.sfxVolume,
      });
      saveStats(this.stats);
      this.refreshStatsHud();
    };

    const bgmToggle = backdrop.querySelector<HTMLButtonElement>('#set-bgm-toggle')!;
    const sfxToggle = backdrop.querySelector<HTMLButtonElement>('#set-sfx-toggle')!;
    const bgmVol = backdrop.querySelector<HTMLInputElement>('#set-bgm-vol')!;
    const sfxVol = backdrop.querySelector<HTMLInputElement>('#set-sfx-vol')!;
    const nightToggle = backdrop.querySelector<HTMLButtonElement>('#set-night-toggle')!;
    const colorSafeToggle = backdrop.querySelector<HTMLButtonElement>('#set-colorsafe-toggle')!;
    const safetyToggle = backdrop.querySelector<HTMLButtonElement>('#set-safety-toggle')!;
    const voiceToggle = backdrop.querySelector<HTMLButtonElement>('#set-voice-toggle')!;
    const examHallToggle = backdrop.querySelector<HTMLButtonElement>('#set-examhall-toggle')!;
    const markSheetToggle = backdrop.querySelector<HTMLButtonElement>('#set-marksheet-toggle')!;
    const oneHandedToggle = backdrop.querySelector<HTMLButtonElement>('#set-onehanded-toggle')!;
    const examDateInput = backdrop.querySelector<HTMLInputElement>('#set-exam-date')!;

    bgmToggle.addEventListener('click', () => {
      this.stats.bgmEnabled = !this.stats.bgmEnabled;
      bgmToggle.textContent = this.stats.bgmEnabled ? 'ON' : 'OFF';
      bgmToggle.classList.toggle('active', this.stats.bgmEnabled);
      audio.playClick();
      applyAudio();
    });
    sfxToggle.addEventListener('click', () => {
      this.stats.sfxEnabled = !this.stats.sfxEnabled;
      sfxToggle.textContent = this.stats.sfxEnabled ? 'ON' : 'OFF';
      sfxToggle.classList.toggle('active', this.stats.sfxEnabled);
      applyAudio();
      audio.playClick();
    });
    bgmVol.addEventListener('input', () => {
      this.stats.bgmVolume = Number(bgmVol.value);
      applyAudio();
    });
    sfxVol.addEventListener('input', () => {
      this.stats.sfxVolume = Number(sfxVol.value);
      applyAudio();
      audio.playTick();
    });

    nightToggle.addEventListener('click', () => {
      this.stats.nightMode = !this.stats.nightMode;
      this.applyAccessibilityTheme();
      nightToggle.classList.toggle('active', this.stats.nightMode);
      nightToggle.textContent = `🌙 ダーク: ${this.stats.nightMode ? 'ON' : 'OFF'}`;
      saveStats(this.stats);
      this.drawActiveCanvas();
      audio.playClick();
    });
    colorSafeToggle.addEventListener('click', () => {
      this.stats.colorSafeMode = !this.stats.colorSafeMode;
      this.applyAccessibilityTheme();
      colorSafeToggle.classList.toggle('active', this.stats.colorSafeMode);
      colorSafeToggle.textContent = `👁 色覚ラベル: ${this.stats.colorSafeMode ? 'ON' : 'OFF'}`;
      saveStats(this.stats);
      this.drawActiveCanvas();
      audio.playClick();
    });
    safetyToggle.addEventListener('click', () => {
      this.stats.labSafetyEnabled = !this.stats.labSafetyEnabled;
      safetyToggle.classList.toggle('active', this.stats.labSafetyEnabled);
      safetyToggle.textContent = this.stats.labSafetyEnabled ? 'ON（有効）' : 'OFF';
      saveStats(this.stats);
      audio.playClick();
    });
    voiceToggle.addEventListener('click', () => {
      this.stats.voiceTutorEnabled = !this.stats.voiceTutorEnabled;
      voiceToggle.classList.toggle('active', this.stats.voiceTutorEnabled);
      voiceToggle.textContent = this.stats.voiceTutorEnabled ? 'ON（自動読上）' : 'OFF';
      saveStats(this.stats);
      audio.playClick();
      if (this.stats.voiceTutorEnabled) {
        speakJapanese('音声ガイドと耳学習モードをオンにしました。解説を自動で読み上げます。', true);
      } else {
        stopSpeaking();
      }
    });
    examHallToggle.addEventListener('click', () => {
      this.stats.examHallMode = !this.stats.examHallMode;
      examHallToggle.classList.toggle('active', this.stats.examHallMode);
      examHallToggle.textContent = this.stats.examHallMode ? 'ON（本番緊張）' : 'OFF';
      const isStageLike = this.screen.startsWith('stage_') || this.screen === 'fusion_boss';
      audio.setExamHallAmbient(this.stats.examHallMode && isStageLike);
      saveStats(this.stats);
      audio.playClick();
    });
    markSheetToggle.addEventListener('click', () => {
      this.stats.markSheetMode = !this.stats.markSheetMode;
      markSheetToggle.classList.toggle('active', this.stats.markSheetMode);
      markSheetToggle.textContent = this.stats.markSheetMode ? 'ON（マーク式）' : 'OFF（4択）';
      saveStats(this.stats);
      audio.playClick();
    });
    oneHandedToggle.addEventListener('click', () => {
      this.stats.oneHandedMode = !this.stats.oneHandedMode;
      this.applyAccessibilityTheme();
      oneHandedToggle.classList.toggle('active', this.stats.oneHandedMode);
      oneHandedToggle.textContent = this.stats.oneHandedMode ? 'ON（下部操作）' : 'OFF（標準）';
      saveStats(this.stats);
      this.refreshStatsHud();
      this.resizeCanvas();
      audio.playClick();
    });
    examDateInput.addEventListener('change', () => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(examDateInput.value)) {
        this.stats.examDate = examDateInput.value;
        saveStats(this.stats);
        audio.playClick();
      }
    });

    const importMsg = backdrop.querySelector<HTMLElement>('#set-import-msg')!;
    backdrop.querySelector('#set-export-code')?.addEventListener('click', () => {
      audio.playClick();
      const code = exportSaveDataCode(this.stats);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      importMsg.style.color = '#0d9488';
      importMsg.textContent = '✓ セーブコード（LBSAVE1-...）をクリップボードにコピーしました！';
    });
    backdrop.querySelector('#set-export-json')?.addEventListener('click', () => {
      audio.playClick();
      const json = exportSaveDataJson(this.stats);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'law_breaker_save.json';
      a.click();
      URL.revokeObjectURL(url);
      importMsg.style.color = '#0d9488';
      importMsg.textContent = '✓ law_breaker_save.json を書き出しました！';
    });
    backdrop.querySelector('#set-import-btn')?.addEventListener('click', () => {
      const input = backdrop.querySelector<HTMLInputElement>('#set-import-input')!;
      const restored = importSaveDataText(input.value);
      if (!restored) {
        audio.playQuizWrong();
        importMsg.style.color = '#dc2626';
        importMsg.textContent = '⚠ 復元失敗：正しい JSON または LBSAVE1- コードを入力してください。';
        return;
      }
      this.stats = restored;
      this.applyAccessibilityTheme();
      saveStats(this.stats);
      audio.playStageClear();
      this.closeModal();
      this.render();
    });

    backdrop.querySelector('#set-open-unit-map')?.addEventListener('click', () => {
      audio.playClick();
      this.openUnitMapModal();
    });
    backdrop.querySelector('#set-open-ghost')?.addEventListener('click', () => this.navigate('ghost_duel'));
    backdrop.querySelector('#set-open-trophies')?.addEventListener('click', () => this.navigate('achievements'));
    backdrop.querySelector('#set-open-custom')?.addEventListener('click', () => this.navigate('custom_lab'));
    backdrop.querySelector('#set-open-rank-card')?.addEventListener('click', () => {
      this.lastRunSummary = { mode: 'overview' };
      this.navigate('rank_card');
    });

    backdrop.querySelector('#set-reset-stats')?.addEventListener('click', () => {
      this.stats = {
        ...createFreshStats(),
        bgmEnabled: this.stats.bgmEnabled,
        sfxEnabled: this.stats.sfxEnabled,
        bgmVolume: this.stats.bgmVolume,
        sfxVolume: this.stats.sfxVolume,
        nightMode: this.stats.nightMode,
        colorSafeMode: this.stats.colorSafeMode,
      };
      audio.playClick();
      saveStats(this.stats);
      this.closeModal();
      this.render();
    });

    const closeFn = () => {
      audio.playClick();
      this.closeModal();
    };
    backdrop.querySelector('#modal-close')?.addEventListener('click', closeFn);
    backdrop.querySelector('#modal-ok')?.addEventListener('click', closeFn);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeFn();
    });
  }

  private closeModal(): void {
    if (this.modalEl) {
      this.modalEl.remove();
      this.modalEl = null;
    }
    this.quizOpen = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('app');
  if (root) {
    new LawBreakerApp(root);
  }
});
