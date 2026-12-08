import { DifficultyTier, MistakeEntry, PlayerStats } from './types';

const STORAGE_KEY = 'law_breaker_stats_v1';
const memoryFallback = new Map<string, string>();

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const DEFAULT_STATS: PlayerStats = {
  schemaVersion: 3,
  clearedStages: [],
  comboStreak: 0,
  maxCombo: 0,
  quizTotal: 0,
  quizCorrect: 0,
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.35,
  sfxVolume: 0.7,
  stageFails: {},
  stageQuizWrongs: {},
  bestSprintScore: 0,
  sprintRuns: 0,
  revengeClears: 0,
  customCodesCreated: 0,
  difficultyTier: 'kyotsu',
  bookmarkedStages: [],
  mistakes: [],
  dailyStreak: 0,
  dailyDates: [],
  dailyToday: { date: getLocalDateKey(), physics: false, chemistry: false },
  nightMode: false,
  colorSafeMode: false,
  labSafetyEnabled: true,
  proofClears: 0,
  dimBestScore: 0,
  sigFigBestScore: 0,
  slowMoBonuses: 0,
  isomerSolved: 0,
  diproticSolved: 0,
  decayComboSolved: 0,
  dialogueClears: 0,
  safetyPasses: 0,
  ghostWins: 0,
  ghostBestTimeSec: {},
  pomodoroSessions: 0,
  unlockedTrophies: [],
  // Steps 56–65 extensions
  voiceTutorEnabled: false,
  examHallMode: false,
  examDate: '',
  markSheetMode: false,
  oneHandedMode: false,
  fusionBossCleared: [],
  estimationBestScore: 0,
  unlockedQuotes: [],
  lastQuoteDate: '',
  lastOmikujiRank: '',
};

function sanitizeCountMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = Math.floor(v);
    }
  }
  return out;
}

function sanitizeFloatMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = Number(v.toFixed(1));
    }
  }
  return out;
}

function sanitizeMistakes(raw: unknown): MistakeEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: MistakeEntry[] = [];
  for (const item of raw.slice(0, 80)) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Partial<MistakeEntry>;
    if (typeof m.stageId === 'string' && typeof m.summary === 'string') {
      out.push({
        id: typeof m.id === 'string' ? m.id : `m_${Date.now()}_${out.length}`,
        stageId: m.stageId,
        stageTitle: typeof m.stageTitle === 'string' ? m.stageTitle : m.stageId,
        subject: m.subject === 'chemistry' ? 'chemistry' : 'physics',
        kind: m.kind === 'quiz' ? 'quiz' : 'gimmick',
        summary: m.summary.slice(0, 240),
        timestamp: typeof m.timestamp === 'number' && Number.isFinite(m.timestamp) ? m.timestamp : Date.now(),
      });
    }
  }
  return out;
}

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((x): x is string => typeof x === 'string')));
}

export function createFreshStats(): PlayerStats {
  return {
    ...DEFAULT_STATS,
    clearedStages: [],
    stageFails: {},
    stageQuizWrongs: {},
    bookmarkedStages: [],
    mistakes: [],
    dailyDates: [],
    dailyToday: { date: getLocalDateKey(), physics: false, chemistry: false },
    ghostBestTimeSec: {},
    unlockedTrophies: [],
    fusionBossCleared: [],
    unlockedQuotes: [],
  };
}

export function sanitizeStats(raw: unknown): PlayerStats {
  if (!raw || typeof raw !== 'object') {
    return createFreshStats();
  }
  const r = raw as Partial<PlayerStats>;
  const today = getLocalDateKey();
  const tier: DifficultyTier =
    r.difficultyTier === 'kokkoritsu' || r.difficultyTier === 'med' ? r.difficultyTier : 'kyotsu';
  const dailyToday =
    r.dailyToday && typeof r.dailyToday === 'object' && r.dailyToday.date === today
      ? {
          date: today,
          physics: Boolean(r.dailyToday.physics),
          chemistry: Boolean(r.dailyToday.chemistry),
        }
      : { date: today, physics: false, chemistry: false };

  return {
    schemaVersion: 4,
    clearedStages: sanitizeStringArray(r.clearedStages),
    comboStreak: Number.isFinite(r.comboStreak) ? Math.max(0, Math.floor(r.comboStreak!)) : 0,
    maxCombo: Number.isFinite(r.maxCombo) ? Math.max(0, Math.floor(r.maxCombo!)) : 0,
    quizTotal: Number.isFinite(r.quizTotal) ? Math.max(0, Math.floor(r.quizTotal!)) : 0,
    quizCorrect: Number.isFinite(r.quizCorrect) ? Math.max(0, Math.floor(r.quizCorrect!)) : 0,
    bgmEnabled: typeof r.bgmEnabled === 'boolean' ? r.bgmEnabled : DEFAULT_STATS.bgmEnabled,
    sfxEnabled: typeof r.sfxEnabled === 'boolean' ? r.sfxEnabled : DEFAULT_STATS.sfxEnabled,
    bgmVolume: Number.isFinite(r.bgmVolume) ? Math.min(1, Math.max(0, r.bgmVolume!)) : DEFAULT_STATS.bgmVolume,
    sfxVolume: Number.isFinite(r.sfxVolume) ? Math.min(1, Math.max(0, r.sfxVolume!)) : DEFAULT_STATS.sfxVolume,
    stageFails: sanitizeCountMap(r.stageFails),
    stageQuizWrongs: sanitizeCountMap(r.stageQuizWrongs),
    bestSprintScore: Number.isFinite(r.bestSprintScore)
      ? Math.min(100, Math.max(0, Math.floor(r.bestSprintScore!)))
      : 0,
    sprintRuns: Number.isFinite(r.sprintRuns) ? Math.max(0, Math.floor(r.sprintRuns!)) : 0,
    revengeClears: Number.isFinite(r.revengeClears) ? Math.max(0, Math.floor(r.revengeClears!)) : 0,
    customCodesCreated: Number.isFinite(r.customCodesCreated)
      ? Math.max(0, Math.floor(r.customCodesCreated!))
      : 0,
    difficultyTier: tier,
    bookmarkedStages: sanitizeStringArray(r.bookmarkedStages),
    mistakes: sanitizeMistakes(r.mistakes),
    dailyStreak: Number.isFinite(r.dailyStreak) ? Math.max(0, Math.floor(r.dailyStreak!)) : 0,
    dailyDates: sanitizeStringArray(r.dailyDates).slice(-60),
    dailyToday,
    nightMode: Boolean(r.nightMode),
    colorSafeMode: Boolean(r.colorSafeMode),
    labSafetyEnabled: typeof r.labSafetyEnabled === 'boolean' ? r.labSafetyEnabled : true,
    proofClears: Number.isFinite(r.proofClears) ? Math.max(0, Math.floor(r.proofClears!)) : 0,
    dimBestScore: Number.isFinite(r.dimBestScore) ? Math.max(0, Math.floor(r.dimBestScore!)) : 0,
    sigFigBestScore: Number.isFinite(r.sigFigBestScore) ? Math.max(0, Math.floor(r.sigFigBestScore!)) : 0,
    slowMoBonuses: Number.isFinite(r.slowMoBonuses) ? Math.max(0, Math.floor(r.slowMoBonuses!)) : 0,
    isomerSolved: Number.isFinite(r.isomerSolved) ? Math.max(0, Math.floor(r.isomerSolved!)) : 0,
    diproticSolved: Number.isFinite(r.diproticSolved) ? Math.max(0, Math.floor(r.diproticSolved!)) : 0,
    decayComboSolved: Number.isFinite(r.decayComboSolved) ? Math.max(0, Math.floor(r.decayComboSolved!)) : 0,
    dialogueClears: Number.isFinite(r.dialogueClears) ? Math.max(0, Math.floor(r.dialogueClears!)) : 0,
    safetyPasses: Number.isFinite(r.safetyPasses) ? Math.max(0, Math.floor(r.safetyPasses!)) : 0,
    ghostWins: Number.isFinite(r.ghostWins) ? Math.max(0, Math.floor(r.ghostWins!)) : 0,
    ghostBestTimeSec: sanitizeFloatMap(r.ghostBestTimeSec),
    pomodoroSessions: Number.isFinite(r.pomodoroSessions) ? Math.max(0, Math.floor(r.pomodoroSessions!)) : 0,
    unlockedTrophies: sanitizeStringArray(r.unlockedTrophies),
    voiceTutorEnabled: Boolean(r.voiceTutorEnabled),
    examHallMode: Boolean(r.examHallMode),
    examDate: typeof r.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.examDate) ? r.examDate : '',
    markSheetMode: Boolean(r.markSheetMode),
    oneHandedMode: Boolean(r.oneHandedMode),
    fusionBossCleared: sanitizeStringArray(r.fusionBossCleared),
    estimationBestScore: Number.isFinite(r.estimationBestScore)
      ? Math.max(0, Math.floor(r.estimationBestScore!))
      : 0,
    unlockedQuotes: sanitizeStringArray(r.unlockedQuotes),
    lastQuoteDate: typeof r.lastQuoteDate === 'string' ? r.lastQuoteDate.slice(0, 16) : '',
    lastOmikujiRank: typeof r.lastOmikujiRank === 'string' ? r.lastOmikujiRank.slice(0, 8) : '',
  };
}

export function exportSaveDataJson(stats: PlayerStats): string {
  return JSON.stringify(sanitizeStats(stats), null, 2);
}

export function importSaveDataText(raw: string): PlayerStats | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    let jsonStr = trimmed;
    if (trimmed.startsWith('LBSAVE1-')) {
      const b64 = trimmed.slice('LBSAVE1-'.length);
      jsonStr = decodeURIComponent(escape(window.atob(b64)));
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as Partial<PlayerStats>).clearedStages)) {
      return null;
    }
    return sanitizeStats(parsed);
  } catch {
    return null;
  }
}

export function exportSaveDataCode(stats: PlayerStats): string {
  const json = JSON.stringify(sanitizeStats(stats));
  try {
    const b64 = window.btoa(unescape(encodeURIComponent(json)));
    return `LBSAVE1-${b64}`;
  } catch {
    return json;
  }
}

function readLocalFallback(): PlayerStats | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeStats(JSON.parse(raw));
  } catch {
    const mem = memoryFallback.get(STORAGE_KEY);
    if (mem) {
      try {
        return sanitizeStats(JSON.parse(mem));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function writeLocalFallback(stats: PlayerStats): void {
  const serialized = JSON.stringify(stats);
  memoryFallback.set(STORAGE_KEY, serialized);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Sandboxed iframe — in-memory fallback already updated.
  }
}

export async function loadStats(): Promise<PlayerStats> {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage) {
    try {
      const result = await Promise.race([
        pfStorage.get<PlayerStats>(STORAGE_KEY, DEFAULT_STATS),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      if (result) return sanitizeStats(result);
    } catch {
      // Fall through to local fallback
    }
  }
  return readLocalFallback() ?? createFreshStats();
}

export async function saveStats(stats: PlayerStats): Promise<void> {
  const clean = sanitizeStats(stats);
  writeLocalFallback(clean);
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage) {
    try {
      await pfStorage.set(STORAGE_KEY, clean);
    } catch {
      // Non-fatal
    }
  }
}

export function registerAutoSave(getStats: () => PlayerStats): () => void {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage?.onAutoSave) {
    return pfStorage.onAutoSave(
      () => ({
        [STORAGE_KEY]: sanitizeStats(getStats()),
      }),
      { intervalMs: 10000 }
    );
  }
  return () => {};
}

export function getAccuracyRate(stats: PlayerStats): number {
  if (stats.quizTotal <= 0) return 0;
  return Math.round((stats.quizCorrect / stats.quizTotal) * 100);
}
