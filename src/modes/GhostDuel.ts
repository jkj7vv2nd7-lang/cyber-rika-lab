import { getStageById } from '../data/curriculum';
import { PlayerStats, StageMeta, SubjectId } from '../types';

export interface GhostDuelRun {
  subject: SubjectId;
  rivalName: string;
  stages: StageMeta[];
  stepIndex: number;
  startTimeMs: number;
  rivalTotalSec: number;
}

const GHOST_PHYSICS_IDS = ['physics_1', 'physics_3', 'physics_6'];
const GHOST_CHEM_IDS = ['chem_1', 'chem_3', 'chem_7'];

export function createGhostDuelRun(subject: SubjectId, stats: PlayerStats): GhostDuelRun {
  const ids = subject === 'physics' ? GHOST_PHYSICS_IDS : GHOST_CHEM_IDS;
  const stages = ids
    .map((id) => getStageById(id))
    .filter((s): s is StageMeta => Boolean(s));

  const pb = stats.ghostBestTimeSec[subject];
  const rivalTotalSec = pb ? Math.max(25, Number((pb * 0.96).toFixed(1))) : subject === 'physics' ? 75 : 80;
  const rivalName = pb ? `自己ベストゴースト (${pb.toFixed(1)}s)` : 'AIライバル（偏差値68ゴースト）';

  return {
    subject,
    rivalName,
    stages,
    stepIndex: 0,
    startTimeMs: performance.now(),
    rivalTotalSec,
  };
}
