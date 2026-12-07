import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyReviewUpdate,
  applyScoreUpdate,
  checkCompoundRecipe,
  computeRatingStats,
  createEmptyState,
  formatTimeHHmm,
  getLeaderboardEntries,
  isTenTinClass,
  makePlayerKey,
  mergeLegacyReviews,
} from './gameLogic.ts';
import { buildExportRows, EXPORT_HEADERS, sanitizeSpreadsheetCell, toCsvString } from './exportSheet.ts';

test('player key ignores case and leading/trailing spaces', () => {
  assert.equal(makePlayerKey('  Minh Anh ', ' 10 Hóa '), makePlayerKey('minh anh', '10 hóa'));
});

test('high score auto-saves only when higher and preserves original casing', () => {
  let state = createEmptyState();

  const r1 = applyScoreUpdate(state, {
    name: '  Nguyễn An ',
    className: '10 Hóa',
    mode: 'compound',
    score: 120,
    now: 1000,
  });
  state = r1.nextState;
  assert.equal(r1.updated, true);
  assert.equal(r1.isNewRecord, true);
  assert.equal(r1.bestScore, 120);

  // Lower score with different casing should NOT overwrite bestScore or display name
  const r2 = applyScoreUpdate(state, {
    name: 'nguyễn an',
    className: '10 hóa',
    mode: 'compound',
    score: 80,
    now: 2000,
  });
  state = r2.nextState;
  assert.equal(r2.isNewRecord, false);
  assert.equal(r2.bestScore, 120);

  const board = getLeaderboardEntries(state, 'compound');
  assert.equal(board.length, 1);
  assert.equal(board[0].name, 'Nguyễn An');
  assert.equal(board[0].score, 120);
  assert.equal(board[0].achievedAt, 1000);
});

test('zero-score runs are never recorded on leaderboard', () => {
  const state = createEmptyState();
  const res = applyScoreUpdate(state, {
    name: 'Bình',
    className: '10 Toán',
    mode: 'mine',
    score: 0,
    now: 1000,
  });
  assert.equal(res.updated, false);
  assert.equal(getLeaderboardEntries(res.nextState, 'mine').length, 0);
  assert.equal(getLeaderboardEntries(res.nextState, 'total').length, 0);
});

test('tie-breaker places player who achieved the score earlier above later player', () => {
  let state = createEmptyState();
  state = applyScoreUpdate(state, {
    name: 'Người Sau',
    className: '10 Lí',
    mode: 'reflex',
    score: 150,
    now: 5000,
  }).nextState;

  state = applyScoreUpdate(state, {
    name: 'Người Trước',
    className: '10 Toán',
    mode: 'reflex',
    score: 150,
    now: 2000,
  }).nextState;

  const reflexBoard = getLeaderboardEntries(state, 'reflex');
  assert.equal(reflexBoard[0].name, 'Người Trước');
  assert.equal(reflexBoard[0].rank, 1);
  assert.equal(reflexBoard[1].name, 'Người Sau');
  assert.equal(reflexBoard[1].rank, 2);
});

test('total leaderboard sums best scores across all 3 modes', () => {
  let state = createEmptyState();
  state = applyScoreUpdate(state, { name: 'Lan', className: '10 Sinh 1', mode: 'compound', score: 100, now: 100 }).nextState;
  state = applyScoreUpdate(state, { name: 'Lan', className: '10 Sinh 1', mode: 'mine', score: 200, now: 200 }).nextState;
  state = applyScoreUpdate(state, { name: 'Lan', className: '10 Sinh 1', mode: 'reflex', score: 50, now: 300 }).nextState;

  const totalBoard = getLeaderboardEntries(state, 'total');
  assert.equal(totalBoard.length, 1);
  assert.equal(totalBoard[0].score, 350);
  assert.equal(totalBoard[0].achievedAt, 300);
});

test('10 Tin players are excluded from leaderboards, ratings, and exports', () => {
  assert.equal(isTenTinClass('10 Tin'), true);
  assert.equal(isTenTinClass('10tin'), true);
  assert.equal(isTenTinClass('10 Toán'), false);

  let state = createEmptyState();
  const scoreRes = applyScoreUpdate(state, {
    name: 'Ẩn Danh',
    className: '10 Tin',
    mode: 'compound',
    score: 999,
    now: 1000,
  });
  state = scoreRes.nextState;
  assert.equal(scoreRes.isExcludedClass, true);
  assert.equal(getLeaderboardEntries(state, 'total').length, 0);
  assert.equal(getLeaderboardEntries(state, 'compound').length, 0);

  const reviewRes = applyReviewUpdate(state, {
    name: 'Ẩn Danh',
    className: '10 Tin',
    mode: 'compound',
    rating: 5,
    comment: 'Tuyệt vời',
    now: 1000,
  });
  state = reviewRes.nextState;
  assert.equal(reviewRes.saved, false);
  assert.equal(computeRatingStats(state).totalCount, 0);
  assert.equal(buildExportRows(state).length, 0);
});

test('each player can submit at most one review total; second review is rejected', () => {
  let state = createEmptyState();
  const first = applyReviewUpdate(state, {
    name: 'Hà',
    className: '10 Anh 1',
    mode: 'mine',
    rating: 5,
    comment: 'Hay quá',
    now: 1000,
  });
  assert.equal(first.saved, true);
  assert.equal(first.alreadyReviewed, false);
  state = first.nextState;

  const second = applyReviewUpdate(state, {
    name: 'hà',
    className: '10 anh 1',
    mode: 'compound',
    rating: 3,
    comment: 'Đánh giá lần 2',
    now: 2000,
  });
  assert.equal(second.saved, false);
  assert.equal(second.alreadyReviewed, true);
  state = second.nextState;

  const stats = computeRatingStats(state);
  assert.equal(stats.totalCount, 1);
  assert.equal(stats.formattedAverage, '5,000');
  assert.equal(stats.counts[5], 1);
  assert.equal(stats.counts[3], 0);
});

test('overall rating formats to 3 decimals and merges legacy reviews', () => {
  let state = createEmptyState();
  state = mergeLegacyReviews(state, [
    { name: 'Cũ 1', className: '10 Toán', rating: 5, content: 'Tốt', time: '10:00' },
    { name: 'Cũ 2', className: '10 Văn 1', rating: 4, content: 'Ổn', time: '10:05' },
  ]);
  state = applyReviewUpdate(state, {
    name: 'Mới 1',
    className: '10 Hóa',
    mode: 'reflex',
    rating: 4,
    comment: '',
    now: 3000,
  }).nextState;

  const stats = computeRatingStats(state);
  assert.equal(stats.totalCount, 3);
  assert.equal(stats.formattedAverage, '4,333');
});

test('compound recipe comparison checks multiset equality regardless of order', () => {
  assert.equal(checkCompoundRecipe(['H', 'H', 'O'], ['O', 'H', 'H']), true);
  assert.equal(checkCompoundRecipe(['H', 'H', 'O'], ['H', 'O']), false);
});

test('export builds all 7 required columns and neutralizes CSV formula injection', () => {
  let state = createEmptyState();
  const playTime = new Date(2026, 11, 7, 14, 3, 0).getTime();
  assert.equal(formatTimeHHmm(playTime), '14h03');

  state = applyScoreUpdate(state, {
    name: '=CMD()',
    className: '10 Toán',
    mode: 'compound',
    score: 85,
    now: playTime,
  }).nextState;

  state = applyReviewUpdate(state, {
    name: '=CMD()',
    className: '10 Toán',
    mode: 'compound',
    rating: 5,
    comment: 'OK',
    now: playTime,
  }).nextState;

  const rows = buildExportRows(state);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[0].gameScore, 85);
  assert.equal(rows[0].playerRating, '5');
  assert.equal(rows[0].playTime, '14h03');
  assert.equal(rows[0].averageGameRating, '5,000');

  assert.equal(sanitizeSpreadsheetCell('=CMD()'), "'=CMD()");
  const csv = toCsvString(rows);
  assert.ok(csv.includes(EXPORT_HEADERS[0]));
  assert.ok(csv.includes("'=CMD()"));
});
