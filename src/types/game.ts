export type GameMode = 'compound' | 'mine' | 'reflex';

export type LeaderboardTab = 'total' | GameMode;

export interface ModeScoreRecord {
  bestScore: number;
  achievedAt: number;
}

export interface PlayerRecord {
  key: string;
  name: string;
  className: string;
  scores: Partial<Record<GameMode, ModeScoreRecord>>;
  totalAchievedAt: number;
  lastPlayedAt: number;
}

export interface ReviewRecord {
  id: string;
  playerKey: string;
  name: string;
  className: string;
  mode: GameMode | 'legacy';
  rating: number;
  comment: string;
  createdAt: number;
  timeText: string;
}

export interface PersistedState {
  version: 2;
  players: Record<string, PlayerRecord>;
  reviews: ReviewRecord[];
  banned: string[];
  gateOpen: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  key: string;
  name: string;
  className: string;
  score: number;
  achievedAt: number;
  lastPlayedAt: number;
}

export interface RatingStats {
  totalCount: number;
  average: number | null;
  formattedAverage: string | null;
  counts: Record<1 | 2 | 3 | 4 | 5, number>;
  maxCount: number;
}

export interface SessionUser {
  name: string;
  className: string;
}

export interface RunResultSummary {
  mode: GameMode;
  runScore: number;
  previousBest: number;
  bestScore: number;
  isNewRecord: boolean;
  rank: number | null;
  totalPlayersInMode: number;
  isTenTin: boolean;
  storageFailed: boolean;
}
