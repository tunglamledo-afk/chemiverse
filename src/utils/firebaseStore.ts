import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type {
  GameMode,
  ModeScoreRecord,
  PersistedState,
  PlayerRecord,
  ReviewRecord,
} from '../types/game.ts';
import { createEmptyState, isTenTinClass, makePlayerKey } from './gameLogic.ts';

const RESET_PASSCODE_SHA256 = 'a5a495cbe780ad16c2562d5af0e63d4331558df7f6a60d0cbf1350d7e107daa2';

export interface LegacyReviewInput {
  name?: string;
  className?: string;
  rating?: number;
  stars?: number;
  content?: string;
  comment?: string;
  time?: string;
  createdAt?: number;
}

interface FirestorePlayerDoc {
  epoch: number;
  playerKey: string;
  name: string;
  className: string;
  compoundScore: number;
  compoundAt: number;
  mineScore: number;
  mineAt: number;
  reflexScore: number;
  reflexAt: number;
}

interface FirestoreReviewDoc {
  epoch: number;
  playerKey: string;
  name: string;
  className: string;
  mode: GameMode | 'legacy';
  rating: number;
  comment: string;
  createdAtMs: number;
}

function formatHourMinute(ms: number): string {
  const date = new Date(ms || Date.now());
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}h${mm}`;
}

export async function sha256HexBrowser(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getPlayerDocId(epoch: number, playerKey: string): Promise<string> {
  const hex = await sha256HexBrowser(playerKey);
  return `${epoch}_${hex.slice(0, 40)}`;
}

async function getReviewDocId(
  epoch: number,
  playerKey: string,
  mode: GameMode | 'legacy',
  legacyIndex?: number
): Promise<string> {
  const hex = await sha256HexBrowser(playerKey);
  if (mode === 'legacy' && typeof legacyIndex === 'number') {
    return `${epoch}_legacy_${legacyIndex}_${hex.slice(0, 24)}`;
  }
  return `${epoch}_${hex.slice(0, 40)}`;
}

function buildPersistedState(
  playerDocs: FirestorePlayerDoc[],
  reviewDocs: Array<{ id: string; data: FirestoreReviewDoc }>
): PersistedState {
  const base = createEmptyState();
  const players: Record<string, PlayerRecord> = {};

  for (const docData of playerDocs) {
    if (!docData.playerKey || !docData.name || !docData.className) continue;
    if (isTenTinClass(docData.className)) continue;

    const scores: Partial<Record<GameMode, ModeScoreRecord>> = {};
    const cScore = Number(docData.compoundScore) || 0;
    const cAt = Number(docData.compoundAt) || 0;
    if (cScore > 0) scores.compound = { bestScore: cScore, achievedAt: cAt };

    const mScore = Number(docData.mineScore) || 0;
    const mAt = Number(docData.mineAt) || 0;
    if (mScore > 0) scores.mine = { bestScore: mScore, achievedAt: mAt };

    const rScore = Number(docData.reflexScore) || 0;
    const rAt = Number(docData.reflexAt) || 0;
    if (rScore > 0) scores.reflex = { bestScore: rScore, achievedAt: rAt };

    const timestamps = [cAt, mAt, rAt].filter((t) => t > 0);
    const maxTs = timestamps.length > 0 ? Math.max(...timestamps) : 0;

    players[docData.playerKey] = {
      key: docData.playerKey,
      name: docData.name,
      className: docData.className,
      scores,
      totalAchievedAt: maxTs,
      lastPlayedAt: maxTs,
    };
  }

  const reviews: ReviewRecord[] = [];
  for (const item of reviewDocs) {
    const r = item.data;
    if (isTenTinClass(r.className ?? '')) continue;
    const rating = Math.round(Number(r.rating));
    if (rating < 1 || rating > 5) continue;
    const createdAt = Number(r.createdAtMs) || 0;
    reviews.push({
      id: item.id,
      playerKey: r.playerKey,
      name: r.name,
      className: r.className ?? '',
      mode: r.mode,
      rating,
      comment: typeof r.comment === 'string' ? r.comment.slice(0, 300) : '',
      createdAt,
      timeText: formatHourMinute(createdAt),
    });
  }

  return {
    ...base,
    players,
    reviews,
  };
}

export function subscribeChemiverseState(
  onUpdate: (state: PersistedState, epoch: number) => void,
  onSyncError?: (err: unknown) => void
): Unsubscribe {
  let activeEpoch: number | null = null;
  let playersCache: FirestorePlayerDoc[] = [];
  let reviewsCache: Array<{ id: string; data: FirestoreReviewDoc }> = [];
  let unsubPlayers: Unsubscribe | null = null;
  let unsubReviews: Unsubscribe | null = null;

  const emit = (epoch: number) => {
    onUpdate(buildPersistedState(playersCache, reviewsCache), epoch);
  };

  const attachEpochQueries = (epoch: number) => {
    if (unsubPlayers) {
      unsubPlayers();
      unsubPlayers = null;
    }
    if (unsubReviews) {
      unsubReviews();
      unsubReviews = null;
    }

    playersCache = [];
    reviewsCache = [];

    const playersQuery = query(
      collection(db, 'players'),
      where('epoch', '==', epoch),
      limit(500)
    );

    unsubPlayers = onSnapshot(
      playersQuery,
      (snap) => {
        playersCache = snap.docs.map((d) => d.data() as FirestorePlayerDoc);
        emit(epoch);
      },
      (error) => {
        if (onSyncError) onSyncError(error);
        handleFirestoreError(error, OperationType.LIST, 'players');
      }
    );

    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('epoch', '==', epoch),
      limit(1000)
    );

    unsubReviews = onSnapshot(
      reviewsQuery,
      (snap) => {
        reviewsCache = snap.docs.map((d) => ({
          id: d.id,
          data: d.data() as FirestoreReviewDoc,
        }));
        emit(epoch);
      },
      (error) => {
        if (onSyncError) onSyncError(error);
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      }
    );
  };

  const metaRef = doc(db, 'meta', 'arena');
  const unsubMeta = onSnapshot(
    metaRef,
    (snap) => {
      const nextEpoch = snap.exists() ? Number(snap.data()?.epoch) || 1 : 1;
      if (nextEpoch !== activeEpoch) {
        activeEpoch = nextEpoch;
        attachEpochQueries(activeEpoch);
      }
    },
    (error) => {
      if (onSyncError) onSyncError(error);
      handleFirestoreError(error, OperationType.GET, 'meta/arena');
    }
  );

  return () => {
    unsubMeta();
    if (unsubPlayers) unsubPlayers();
    if (unsubReviews) unsubReviews();
  };
}

export async function savePlayerScoreToFirestore(
  epoch: number,
  params: {
    name: string;
    className: string;
    mode: GameMode;
    score: number;
  }
): Promise<{
  isNewRecord: boolean;
  previousBest: number;
  bestScore: number;
}> {
  const cleanName = params.name.trim().slice(0, 60);
  const cleanClass = params.className.trim().slice(0, 30);
  const score = Math.max(0, Math.min(100000, Math.round(Number(params.score) || 0)));

  if (!cleanName || !cleanClass || isTenTinClass(cleanClass)) {
    return { isNewRecord: false, previousBest: 0, bestScore: score };
  }

  const playerKey = makePlayerKey(cleanName, cleanClass);
  const docId = await getPlayerDocId(epoch, playerKey);
  const playerRef = doc(db, 'players', docId);
  const now = Date.now();

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(playerRef);
      if (!snap.exists()) {
        if (score <= 0) {
          return { isNewRecord: false, previousBest: 0, bestScore: 0 };
        }
        const newDoc: FirestorePlayerDoc & { updatedAt: ReturnType<typeof serverTimestamp> } = {
          epoch,
          playerKey,
          name: cleanName,
          className: cleanClass,
          compoundScore: params.mode === 'compound' ? score : 0,
          compoundAt: params.mode === 'compound' ? now : 0,
          mineScore: params.mode === 'mine' ? score : 0,
          mineAt: params.mode === 'mine' ? now : 0,
          reflexScore: params.mode === 'reflex' ? score : 0,
          reflexAt: params.mode === 'reflex' ? now : 0,
          updatedAt: serverTimestamp(),
        };
        tx.set(playerRef, newDoc);
        return { isNewRecord: true, previousBest: 0, bestScore: score };
      }

      const existing = snap.data() as FirestorePlayerDoc;
      const scoreField =
        params.mode === 'compound'
          ? 'compoundScore'
          : params.mode === 'mine'
          ? 'mineScore'
          : 'reflexScore';
      const atField =
        params.mode === 'compound'
          ? 'compoundAt'
          : params.mode === 'mine'
          ? 'mineAt'
          : 'reflexAt';

      const previousBest = Number(existing[scoreField]) || 0;
      if (score <= 0 || score <= previousBest) {
        return { isNewRecord: false, previousBest, bestScore: previousBest };
      }

      tx.update(playerRef, {
        [scoreField]: score,
        [atField]: now,
        updatedAt: serverTimestamp(),
      });
      return { isNewRecord: true, previousBest, bestScore: score };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `players/${docId}`);
  }
}

export async function saveReviewToFirestore(
  epoch: number,
  params: {
    name: string;
    className: string;
    mode: GameMode;
    rating: number;
    comment: string;
  }
): Promise<{ saved: boolean; alreadyReviewed: boolean }> {
  const cleanName = params.name.trim().slice(0, 60);
  const cleanClass = params.className.trim().slice(0, 30);
  const rating = Math.round(Number(params.rating));
  const cleanComment = params.comment.trim().slice(0, 300);

  if (!cleanName || !cleanClass || isTenTinClass(cleanClass) || rating < 1 || rating > 5) {
    return { saved: false, alreadyReviewed: false };
  }

  const playerKey = makePlayerKey(cleanName, cleanClass);
  const docId = await getReviewDocId(epoch, playerKey, params.mode);
  const reviewRef = doc(db, 'reviews', docId);
  const now = Date.now();

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(reviewRef);
      if (snap.exists()) {
        return { saved: false, alreadyReviewed: true };
      }
      tx.set(reviewRef, {
        epoch,
        playerKey,
        name: cleanName,
        className: cleanClass,
        mode: params.mode,
        rating,
        comment: cleanComment,
        createdAtMs: now,
        updatedAt: serverTimestamp(),
      });
      return { saved: true, alreadyReviewed: false };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reviews/${docId}`);
  }
}

export async function mergeLegacyReviewsToFirestore(
  epoch: number,
  legacyReviews: LegacyReviewInput[]
): Promise<void> {
  if (epoch !== 1 || legacyReviews.length === 0) return;

  const batch = writeBatch(db);
  let count = 0;

  for (let idx = 0; idx < legacyReviews.length && count < 100; idx += 1) {
    const raw = legacyReviews[idx];
    const rating = Math.round(Number(raw?.rating ?? raw?.stars ?? 0));
    if (rating < 1 || rating > 5) continue;

    const cleanClass = String(raw?.className ?? '').trim().slice(0, 30);
    if (isTenTinClass(cleanClass)) continue;

    const cleanName = String(raw?.name ?? 'Người chơi').trim().slice(0, 60) || 'Người chơi';
    const playerKey = cleanClass ? makePlayerKey(cleanName, cleanClass) : `legacy_${idx}`;
    const docId = await getReviewDocId(1, playerKey, 'legacy', idx);

    batch.set(
      doc(db, 'reviews', docId),
      {
        epoch: 1,
        playerKey,
        name: cleanName,
        className: cleanClass,
        mode: 'legacy',
        rating,
        comment: String(raw?.comment ?? raw?.content ?? '').trim().slice(0, 300),
        createdAtMs: Number(raw?.createdAt) || Date.now(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    count += 1;
  }

  if (count === 0) return;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reviews');
  }
}

export async function resetArenaInFirestore(
  currentEpoch: number,
  passcode: string
): Promise<{ ok: boolean; error?: string; nextEpoch?: number }> {
  const trimmed = passcode;
  if (!trimmed) {
    return { ok: false, error: 'Vui lòng nhập mật mã xác nhận.' };
  }

  const candidateDigest = await sha256HexBrowser(trimmed);
  if (candidateDigest !== RESET_PASSCODE_SHA256) {
    return { ok: false, error: 'Mật mã không đúng.' };
  }

  let liveEpoch = Math.max(1, currentEpoch);
  try {
    const arenaSnap = await getDoc(doc(db, 'meta', 'arena'));
    if (arenaSnap.exists()) {
      liveEpoch = Math.max(1, Number(arenaSnap.data()?.epoch) || 1);
    }
  } catch {
    // Fall back to tracked epoch if read fails
  }

  const nextEpoch = liveEpoch + 1;
  const batch = writeBatch(db);
  batch.set(doc(db, 'meta', 'resetProof'), {
    epoch: nextEpoch,
    passcode: trimmed,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'meta', 'arena'), {
    epoch: nextEpoch,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { ok: true, nextEpoch };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/arena');
  }
}
