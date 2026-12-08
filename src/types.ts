export type ScreenId =
  | 'title'
  | 'map_physics'
  | 'map_chemistry'
  | 'graph_exam'
  | 'codex'
  | 'exam_sprint'
  | 'rank_card'
  | 'custom_lab'
  | 'proof_builder'
  | 'dimension_validator'
  | 'sigfig_rush'
  | 'dialogue_hunter'
  | 'mistake_notebook'
  | 'ghost_duel'
  | 'achievements'
  | 'fusion_boss'
  | 'estimation_rush'
  | 'stage_physics_1'
  | 'stage_physics_2'
  | 'stage_physics_3'
  | 'stage_physics_4'
  | 'stage_physics_5'
  | 'stage_physics_6'
  | 'stage_physics_7'
  | 'stage_physics_8'
  | 'stage_physics_9'
  | 'stage_physics_10'
  | 'stage_physics_11'
  | 'stage_physics_12'
  | 'stage_chem_1'
  | 'stage_chem_2'
  | 'stage_chem_3'
  | 'stage_chem_4'
  | 'stage_chem_5'
  | 'stage_chem_6'
  | 'stage_chem_7'
  | 'stage_chem_8'
  | 'stage_chem_9';

export type SubjectId = 'physics' | 'chemistry';

export type DifficultyTier = 'kyotsu' | 'kokkoritsu' | 'med';

export type PlayableStageId =
  | 'physics_1'
  | 'physics_2'
  | 'physics_3'
  | 'physics_4'
  | 'physics_5'
  | 'physics_6'
  | 'physics_7'
  | 'physics_8'
  | 'physics_9'
  | 'physics_10'
  | 'physics_11'
  | 'physics_12'
  | 'chem_1'
  | 'chem_2'
  | 'chem_3'
  | 'chem_4'
  | 'chem_5'
  | 'chem_6'
  | 'chem_7'
  | 'chem_8'
  | 'chem_9';

export type CustomStageParams = Record<string, number>;

export interface CustomChallengePayload {
  stageId: PlayableStageId;
  params: CustomStageParams;
  label?: string;
}

export interface MistakeEntry {
  id: string;
  stageId: string;
  stageTitle: string;
  subject: SubjectId;
  kind: 'gimmick' | 'quiz';
  summary: string;
  timestamp: number;
}

export interface DailyProgress {
  date: string;
  physics: boolean;
  chemistry: boolean;
}

export interface RunSummaryData {
  mode: 'overview' | 'sprint' | 'revenge' | 'ghost';
  sprintScore?: number;
  sprintCorrect?: number;
  sprintTotal?: number;
  sprintSpeedBonus?: number;
  sprintTimeLeft?: number;
  revengeStages?: string[];
  revengeCleared?: number;
  ghostSubject?: SubjectId;
  ghostPlayerSec?: number;
  ghostRivalSec?: number;
  ghostWon?: boolean;
}

export interface QuizQuestion {
  title: string;
  question: string;
  choices: [string, string, string];
  correctIndex: number;
  correctExplanation: string;
  wrongExplanation: string;
  formulaHint?: string;
}

export interface StageMeta {
  id: string;
  code: string;
  subject: SubjectId;
  area: string;
  title: string;
  subtitle: string;
  formula: string;
  playable: boolean;
  screenId?: ScreenId;
  quiz?: QuizQuestion;
}

export interface AreaMeta {
  id: string;
  name: string;
  subject: SubjectId;
  description: string;
}

export interface PlayerStats {
  schemaVersion: number;
  clearedStages: string[];
  comboStreak: number;
  maxCombo: number;
  quizTotal: number;
  quizCorrect: number;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
  stageFails: Record<string, number>;
  stageQuizWrongs: Record<string, number>;
  bestSprintScore: number;
  sprintRuns: number;
  revengeClears: number;
  customCodesCreated: number;
  // Steps 36–55 extensions
  difficultyTier: DifficultyTier;
  bookmarkedStages: string[];
  mistakes: MistakeEntry[];
  dailyStreak: number;
  dailyDates: string[];
  dailyToday: DailyProgress;
  nightMode: boolean;
  colorSafeMode: boolean;
  labSafetyEnabled: boolean;
  proofClears: number;
  dimBestScore: number;
  sigFigBestScore: number;
  slowMoBonuses: number;
  isomerSolved: number;
  diproticSolved: number;
  decayComboSolved: number;
  dialogueClears: number;
  safetyPasses: number;
  ghostWins: number;
  ghostBestTimeSec: Record<string, number>;
  pomodoroSessions: number;
  unlockedTrophies: string[];
  // Steps 56–65 extensions
  voiceTutorEnabled: boolean;
  examHallMode: boolean;
  examDate: string;
  markSheetMode: boolean;
  oneHandedMode: boolean;
  fusionBossCleared: string[];
  estimationBestScore: number;
  unlockedQuotes: string[];
  lastQuoteDate: string;
  lastOmikujiRank: string;
}

export interface GameHandle {
  state: {
    screen: string;
    routeScreen?: string;
    score: number;
    lives: number;
    player: {
      clearedCount: number;
      combo: number;
      accuracy: number;
    };
    activeStage?: string | null;
    quizOpen?: boolean;
    stageDebug?: Record<string, unknown>;
    difficultyTier?: DifficultyTier;
    nightMode?: boolean;
    colorSafeMode?: boolean;
    oneHandedMode?: boolean;
    examHallMode?: boolean;
    voiceTutorEnabled?: boolean;
    markSheetMode?: boolean;
    trophyCount?: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openScreen(screen: ScreenId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        clear(): Promise<void>;
        keys(): Promise<string[]>;
        onAutoSave(
          callback: (reason: string) => Record<string, unknown> | unknown | void,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: unknown;
      multiplayer?: unknown;
    };
  }
}
