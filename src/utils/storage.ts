import type { GameMode, PersistedState } from '../types/game.ts';
import { createEmptyState, makePlayerKey } from './gameLogic.ts';

const KEYS = {
  STATE_BACKUP: 'chemiverse_v2_state',
  LAST_PLAYER: 'chemiverse_v2_last_player',
  TEN_TIN_BEST: 'chemiverse_v2_10tin_local',
  TEN_TIN_REVIEWED: 'chemiverse_v2_10tin_reviewed_local',
  LEGACY_REVIEWS: 'chemiverse_reviews_full_v1',
  LEGACY_CLEARED: 'chemiverse_v2_legacy_cleared',
} as const;

export interface LastPlayerInfo {
  name: string;
  className: string;
}

export function checkLocalStorageWritable(): boolean {
  try {
    const probeKey = '__chemiverse_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function loadLocalStateBackup(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(KEYS.STATE_BACKUP);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || parsed.version !== 2 || !parsed.players || !Array.isArray(parsed.reviews)) {
      return null;
    }
    return {
      version: 2,
      players: parsed.players,
      reviews: parsed.reviews,
      banned: Array.isArray(parsed.banned) ? parsed.banned : [],
      gateOpen: typeof parsed.gateOpen === 'boolean' ? parsed.gateOpen : true,
    };
  } catch {
    return null;
  }
}

export function saveLocalStateBackup(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(KEYS.STATE_BACKUP, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadLastPlayer(): LastPlayerInfo | null {
  try {
    const raw = window.localStorage.getItem(KEYS.LAST_PLAYER);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastPlayerInfo>;
    if (typeof parsed.name === 'string' && typeof parsed.className === 'string') {
      return { name: parsed.name, className: parsed.className };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastPlayer(info: LastPlayerInfo): boolean {
  try {
    window.localStorage.setItem(KEYS.LAST_PLAYER, JSON.stringify(info));
    return true;
  } catch {
    return false;
  }
}

export function clearLastPlayer(): void {
  try {
    window.localStorage.removeItem(KEYS.LAST_PLAYER);
  } catch {
    // ignore storage blocked errors
  }
}

export function loadTenTinBest(name: string, className: string): Partial<Record<GameMode, number>> {
  try {
    const raw = window.localStorage.getItem(KEYS.TEN_TIN_BEST);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<Record<GameMode, number>>>;
    return parsed[makePlayerKey(name, className)] ?? {};
  } catch {
    return {};
  }
}

export function saveTenTinBest(name: string, className: string, mode: GameMode, score: number): {
  bestScore: number;
  previousBest: number;
  isNewRecord: boolean;
  saved: boolean;
} {
  const key = makePlayerKey(name, className);
  try {
    const raw = window.localStorage.getItem(KEYS.TEN_TIN_BEST);
    const parsed: Record<string, Partial<Record<GameMode, number>>> = raw ? JSON.parse(raw) : {};
    const current = parsed[key] ?? {};
    const prev = current[mode] ?? 0;
    const nextBest = Math.max(prev, score);
    const isNewRecord = score > 0 && score > prev;
    if (isNewRecord) {
      parsed[key] = { ...current, [mode]: nextBest };
      window.localStorage.setItem(KEYS.TEN_TIN_BEST, JSON.stringify(parsed));
    }
    return { bestScore: nextBest, previousBest: prev, isNewRecord, saved: true };
  } catch {
    return { bestScore: score, previousBest: 0, isNewRecord: score > 0, saved: false };
  }
}

export function readLegacyReviewsIfPending(): Array<{
  name?: string;
  className?: string;
  rating?: number;
  content?: string;
  time?: string;
}> {
  try {
    if (window.localStorage.getItem(KEYS.LEGACY_CLEARED) === '1') {
      return [];
    }
    const raw = window.localStorage.getItem(KEYS.LEGACY_REVIEWS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markLegacyReviewsCleared(): void {
  try {
    window.localStorage.setItem(KEYS.LEGACY_CLEARED, '1');
    window.localStorage.removeItem(KEYS.LEGACY_REVIEWS);
  } catch {
    // ignore
  }
}

export function getTenTinLocalReviewRating(name: string, className: string): number | null {
  try {
    const raw = window.localStorage.getItem(KEYS.TEN_TIN_REVIEWED);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, number>;
    const val = parsed[makePlayerKey(name, className)];
    return typeof val === 'number' && val >= 1 && val <= 5 ? val : null;
  } catch {
    return null;
  }
}

export function saveTenTinLocalReviewRating(name: string, className: string, rating: number): void {
  try {
    const raw = window.localStorage.getItem(KEYS.TEN_TIN_REVIEWED);
    const parsed: Record<string, number> = raw ? JSON.parse(raw) : {};
    const key = makePlayerKey(name, className);
    if (typeof parsed[key] === 'number') return;
    parsed[key] = Math.max(1, Math.min(5, Math.round(rating)));
    window.localStorage.setItem(KEYS.TEN_TIN_REVIEWED, JSON.stringify(parsed));
  } catch {
    // ignore storage blocked errors
  }
}

export function getInitialFallbackState(): PersistedState {
  return loadLocalStateBackup() ?? createEmptyState();
}
