import type { PersistedState } from '../types/game.ts';
import {
  computeRatingStats,
  formatTimeHHmm,
  getLeaderboardEntries,
  isPlayerBanned,
  isTenTinClass,
} from './gameLogic.ts';

export interface ExportRow {
  rank: number;
  name: string;
  className: string;
  gameScore: number;
  playerRating: string;
  playTime: string;
  averageGameRating: string;
}

export const EXPORT_HEADERS = [
  'Rank',
  'Tên người chơi',
  'Lớp',
  'Điểm game',
  'Điểm chấm game',
  'Thời gian chơi',
  'Điểm chấm game trung bình',
] as const;

export function sanitizeSpreadsheetCell(value: string | number): string {
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function buildExportRows(state: PersistedState): ExportRow[] {
  const totalBoard = getLeaderboardEntries(state, 'total');
  const stats = computeRatingStats(state);
  const overallAvgText = stats.formattedAverage ?? 'Chưa có đánh giá';

  const ratingsByPlayer = new Map<string, number[]>();
  for (const review of state.reviews) {
    if (isPlayerBanned(review.name, state.banned)) continue;
    if (isTenTinClass(review.className)) continue;
    if (review.rating < 1 || review.rating > 5) continue;
    const list = ratingsByPlayer.get(review.playerKey) ?? [];
    list.push(review.rating);
    ratingsByPlayer.set(review.playerKey, list);
  }

  return totalBoard.map((entry) => {
    const playerRatings = ratingsByPlayer.get(entry.key) ?? [];
    let playerRatingText = 'Chưa chấm';
    if (playerRatings.length > 0) {
      const avg = playerRatings.reduce((acc, v) => acc + v, 0) / playerRatings.length;
      playerRatingText = Number.isInteger(avg) ? String(avg) : avg.toFixed(2).replace(/\.?0+$/, '');
    }

    return {
      rank: entry.rank,
      name: entry.name,
      className: entry.className,
      gameScore: entry.score,
      playerRating: playerRatingText,
      playTime: formatTimeHHmm(entry.lastPlayedAt),
      averageGameRating: overallAvgText,
    };
  });
}

function escapeCsvCell(value: string | number): string {
  const safe = sanitizeSpreadsheetCell(value).replace(/"/g, '""');
  return `"${safe}"`;
}

export function toCsvString(rows: ExportRow[]): string {
  const headerLine = EXPORT_HEADERS.map((h) => escapeCsvCell(h)).join(',');
  const bodyLines = rows.map((row) =>
    [
      row.rank,
      row.name,
      row.className,
      row.gameScore,
      row.playerRating,
      row.playTime,
      row.averageGameRating,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
}

export function toTsvString(rows: ExportRow[]): string {
  const headerLine = EXPORT_HEADERS.map((h) => sanitizeSpreadsheetCell(h)).join('\t');
  const bodyLines = rows.map((row) =>
    [
      row.rank,
      row.name,
      row.className,
      row.gameScore,
      row.playerRating,
      row.playTime,
      row.averageGameRating,
    ]
      .map((cell) => sanitizeSpreadsheetCell(cell).replace(/[\t\r\n]+/g, ' '))
      .join('\t')
  );
  return [headerLine, ...bodyLines].join('\n');
}
