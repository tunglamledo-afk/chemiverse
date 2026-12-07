import type {
  GameMode,
  LeaderboardEntry,
  LeaderboardTab,
  PersistedState,
  PlayerRecord,
  RatingStats,
  ReviewRecord,
} from '../types/game.ts';

export const MODES: GameMode[] = ['compound', 'mine', 'reflex'];

export function shuffleArray<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createEmptyState(): PersistedState {
  return {
    version: 2,
    players: {},
    reviews: [],
    banned: [],
    gateOpen: true,
  };
}

export function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

export function makePlayerKey(name: string, className: string): string {
  return `${normalizeText(name)}::${normalizeText(className)}`;
}

export function isTenTinClass(className: string): boolean {
  return className.trim().replace(/\s+/g, '').toLowerCase() === '10tin';
}

export function isPlayerBanned(name: string, bannedList: string[]): boolean {
  const target = normalizeText(name);
  if (!target) return false;
  return bannedList.some((item) => normalizeText(item) === target);
}

export function formatTimeHHmm(epochMs: number): string {
  if (!Number.isFinite(epochMs) || epochMs <= 0) return '--h--';
  const date = new Date(epochMs);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}h${minutes}`;
}

export function getPlayerModeBest(player: PlayerRecord | undefined, mode: GameMode): number {
  if (!player) return 0;
  return player.scores[mode]?.bestScore ?? 0;
}

export function getPlayerTotalScore(player: PlayerRecord | undefined): number {
  if (!player) return 0;
  return MODES.reduce((sum, mode) => sum + getPlayerModeBest(player, mode), 0);
}

export function applyScoreUpdate(
  state: PersistedState,
  input: { name: string; className: string; mode: GameMode; score: number; now?: number }
): {
  nextState: PersistedState;
  updated: boolean;
  isNewRecord: boolean;
  previousBest: number;
  bestScore: number;
  isExcludedClass: boolean;
} {
  const cleanName = input.name.trim();
  const cleanClass = input.className.trim();
  const now = input.now ?? Date.now();
  const score = Math.max(0, Math.floor(input.score));

  if (!cleanName || !cleanClass || isPlayerBanned(cleanName, state.banned)) {
    return {
      nextState: state,
      updated: false,
      isNewRecord: false,
      previousBest: 0,
      bestScore: 0,
      isExcludedClass: isTenTinClass(cleanClass),
    };
  }

  if (isTenTinClass(cleanClass)) {
    return {
      nextState: state,
      updated: false,
      isNewRecord: false,
      previousBest: 0,
      bestScore: score,
      isExcludedClass: true,
    };
  }

  if (score <= 0) {
    const existingPlayer = state.players[makePlayerKey(cleanName, cleanClass)];
    const prev = getPlayerModeBest(existingPlayer, input.mode);
    return {
      nextState: state,
      updated: false,
      isNewRecord: false,
      previousBest: prev,
      bestScore: prev,
      isExcludedClass: false,
    };
  }

  const key = makePlayerKey(cleanName, cleanClass);
  const existing = state.players[key];
  const previousBest = getPlayerModeBest(existing, input.mode);

  const playerCopy: PlayerRecord = existing
    ? {
        ...existing,
        scores: { ...existing.scores },
        lastPlayedAt: now,
      }
    : {
        key,
        name: cleanName,
        className: cleanClass,
        scores: {},
        totalAchievedAt: now,
        lastPlayedAt: now,
      };

  let isNewRecord = false;
  if (score > previousBest) {
    playerCopy.scores[input.mode] = {
      bestScore: score,
      achievedAt: now,
    };
    playerCopy.totalAchievedAt = now;
    isNewRecord = true;
  }

  const nextState: PersistedState = {
    ...state,
    players: {
      ...state.players,
      [key]: playerCopy,
    },
  };

  return {
    nextState,
    updated: true,
    isNewRecord,
    previousBest,
    bestScore: Math.max(previousBest, score),
    isExcludedClass: false,
  };
}

export function getPlayerReview(
  state: PersistedState,
  name: string,
  className: string
): ReviewRecord | undefined {
  const playerKey = makePlayerKey(name, className);
  return state.reviews.find((r) => r.playerKey === playerKey);
}

export function hasPlayerReviewed(
  state: PersistedState,
  name: string,
  className: string
): boolean {
  return getPlayerReview(state, name, className) !== undefined;
}

export function applyReviewUpdate(
  state: PersistedState,
  input: {
    name: string;
    className: string;
    mode: GameMode;
    rating: number;
    comment: string;
    now?: number;
  }
): {
  nextState: PersistedState;
  saved: boolean;
  alreadyReviewed: boolean;
  isExcludedClass: boolean;
} {
  const cleanName = input.name.trim();
  const cleanClass = input.className.trim();
  const now = input.now ?? Date.now();
  const rating = Math.round(input.rating);
  const comment = input.comment.trim().slice(0, 300);

  if (!cleanName || !cleanClass || rating < 1 || rating > 5 || isPlayerBanned(cleanName, state.banned)) {
    return {
      nextState: state,
      saved: false,
      alreadyReviewed: false,
      isExcludedClass: isTenTinClass(cleanClass),
    };
  }

  if (isTenTinClass(cleanClass)) {
    return {
      nextState: state,
      saved: false,
      alreadyReviewed: false,
      isExcludedClass: true,
    };
  }

  const playerKey = makePlayerKey(cleanName, cleanClass);
  if (state.reviews.some((r) => r.playerKey === playerKey)) {
    return {
      nextState: state,
      saved: false,
      alreadyReviewed: true,
      isExcludedClass: false,
    };
  }

  const existingPlayer = state.players[playerKey];
  const displayName = existingPlayer?.name ?? cleanName;
  const displayClass = existingPlayer?.className ?? cleanClass;

  const reviewEntry: ReviewRecord = {
    id: playerKey,
    playerKey,
    name: displayName,
    className: displayClass,
    mode: input.mode,
    rating,
    comment,
    createdAt: now,
    timeText: formatTimeHHmm(now),
  };

  return {
    nextState: {
      ...state,
      reviews: [reviewEntry, ...state.reviews],
    },
    saved: true,
    alreadyReviewed: false,
    isExcludedClass: false,
  };
}

export function getLeaderboardEntries(state: PersistedState, tab: LeaderboardTab): LeaderboardEntry[] {
  const rawEntries: Omit<LeaderboardEntry, 'rank'>[] = [];

  for (const player of Object.values(state.players)) {
    if (isPlayerBanned(player.name, state.banned)) continue;
    if (isTenTinClass(player.className)) continue;

    if (tab === 'total') {
      const total = getPlayerTotalScore(player);
      if (total <= 0) continue;
      rawEntries.push({
        key: player.key,
        name: player.name,
        className: player.className,
        score: total,
        achievedAt: player.totalAchievedAt,
        lastPlayedAt: player.lastPlayedAt,
      });
    } else {
      const modeRec = player.scores[tab];
      if (!modeRec || modeRec.bestScore <= 0) continue;
      rawEntries.push({
        key: player.key,
        name: player.name,
        className: player.className,
        score: modeRec.bestScore,
        achievedAt: modeRec.achievedAt,
        lastPlayedAt: player.lastPlayedAt,
      });
    }
  }

  rawEntries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.achievedAt !== b.achievedAt) return a.achievedAt - b.achievedAt;
    return a.key.localeCompare(b.key);
  });

  return rawEntries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function computeRatingStats(state: PersistedState): RatingStats {
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let sum = 0;
  let totalCount = 0;

  for (const review of state.reviews) {
    if (isPlayerBanned(review.name, state.banned)) continue;
    if (isTenTinClass(review.className)) continue;
    const star = Math.round(review.rating);
    if (star < 1 || star > 5) continue;

    counts[star as 1 | 2 | 3 | 4 | 5] += 1;
    sum += star;
    totalCount += 1;
  }

  if (totalCount === 0) {
    return {
      totalCount: 0,
      average: null,
      formattedAverage: null,
      counts,
      maxCount: 0,
    };
  }

  const average = sum / totalCount;
  const formattedAverage = average.toFixed(3).replace('.', ',');
  const maxCount = Math.max(counts[5], counts[4], counts[3], counts[2], counts[1]);

  return {
    totalCount,
    average,
    formattedAverage,
    counts,
    maxCount,
  };
}

export function checkCompoundRecipe(expectedAtoms: string[], selectedAtoms: string[]): boolean {
  if (expectedAtoms.length !== selectedAtoms.length) return false;
  const expected = [...expectedAtoms].sort().join(',');
  const actual = [...selectedAtoms].sort().join(',');
  return expected === actual;
}

export function mergeLegacyReviews(
  state: PersistedState,
  legacyItems: Array<{ name?: string; className?: string; rating?: number; content?: string; time?: string }>
): PersistedState {
  if (!Array.isArray(legacyItems) || legacyItems.length === 0) return state;

  const existingIds = new Set(state.reviews.map((r) => r.id));
  const additions: ReviewRecord[] = [];

  legacyItems.forEach((item, idx) => {
    const cleanName = typeof item.name === 'string' ? item.name.trim() : '';
    const cleanClass = typeof item.className === 'string' ? item.className.trim() : '';
    const star = Math.round(Number(item.rating));
    if (!cleanName || !cleanClass || !Number.isFinite(star) || star < 1 || star > 5) return;
    if (isTenTinClass(cleanClass)) return;

    const playerKey = makePlayerKey(cleanName, cleanClass);
    const id = `legacy::${playerKey}::${idx}::${star}`;
    if (existingIds.has(id)) return;
    existingIds.add(id);

    additions.push({
      id,
      playerKey,
      name: cleanName,
      className: cleanClass,
      mode: 'legacy',
      rating: star,
      comment: typeof item.content === 'string' ? item.content.trim().slice(0, 300) : '',
      createdAt: 0,
      timeText: typeof item.time === 'string' ? item.time : '',
    });
  });

  if (additions.length === 0) return state;
  return {
    ...state,
    reviews: [...state.reviews, ...additions],
  };
}
