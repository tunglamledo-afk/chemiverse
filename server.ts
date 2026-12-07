import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  applyReviewUpdate,
  applyScoreUpdate,
  createEmptyState,
  mergeLegacyReviews,
} from './src/utils/gameLogic.ts';
import type { GameMode, PersistedState } from './src/types/game.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'chemiverse-v2.json');

const RESET_PASSCODE_SHA256 = 'a5a495cbe780ad16c2562d5af0e63d4331558df7f6a60d0cbf1350d7e107daa2';

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyResetPasscode(candidate: unknown): boolean {
  if (typeof candidate !== 'string' || !candidate) return false;
  const envPass = process.env.RESET_PASSCODE;
  if (envPass && envPass.length > 0) {
    return timingSafeHexEqual(sha256Hex(candidate), sha256Hex(envPass));
  }
  return timingSafeHexEqual(sha256Hex(candidate), RESET_PASSCODE_SHA256);
}

function readStore(): PersistedState {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return createEmptyState();
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || parsed.version !== 2 || typeof parsed.players !== 'object' || !Array.isArray(parsed.reviews)) {
      return createEmptyState();
    }
    return {
      version: 2,
      players: parsed.players ?? {},
      reviews: parsed.reviews ?? [],
      banned: Array.isArray(parsed.banned) ? parsed.banned : [],
      gateOpen: true,
    };
  } catch {
    return createEmptyState();
  }
}

function writeStore(state: PersistedState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function isValidMode(mode: unknown): mode is GameMode {
  return mode === 'compound' || mode === 'mine' || mode === 'reflex';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/state', (_req, res) => {
    const state = readStore();
    res.json({ state });
  });

  app.post('/api/score', (req, res) => {
    const { name, className, mode, score } = req.body ?? {};
    if (typeof name !== 'string' || typeof className !== 'string' || !isValidMode(mode)) {
      res.status(400).json({ error: 'Dữ liệu điểm không hợp lệ.' });
      return;
    }

    const numericScore = Number(score);
    if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100000) {
      res.status(400).json({ error: 'Điểm số không hợp lệ.' });
      return;
    }

    const current = readStore();
    const result = applyScoreUpdate(current, {
      name,
      className,
      mode,
      score: numericScore,
      now: Date.now(),
    });

    if (result.updated) {
      writeStore(result.nextState);
    }

    res.json({
      state: result.nextState,
      result: {
        updated: result.updated,
        isNewRecord: result.isNewRecord,
        previousBest: result.previousBest,
        bestScore: result.bestScore,
        isExcludedClass: result.isExcludedClass,
      },
    });
  });

  app.post('/api/review', (req, res) => {
    const { name, className, mode, rating, comment } = req.body ?? {};
    if (typeof name !== 'string' || typeof className !== 'string' || !isValidMode(mode)) {
      res.status(400).json({ error: 'Dữ liệu đánh giá không hợp lệ.' });
      return;
    }

    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400).json({ error: 'Số sao phải từ 1 đến 5.' });
      return;
    }

    const safeComment = typeof comment === 'string' ? comment : '';
    const current = readStore();
    const result = applyReviewUpdate(current, {
      name,
      className,
      mode,
      rating: numericRating,
      comment: safeComment,
      now: Date.now(),
    });

    if (result.saved) {
      writeStore(result.nextState);
    }

    res.json({
      state: result.nextState,
      saved: result.saved,
      isExcludedClass: result.isExcludedClass,
    });
  });

  app.post('/api/merge-legacy', (req, res) => {
    const { legacyReviews } = req.body ?? {};
    if (!Array.isArray(legacyReviews)) {
      res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
      return;
    }

    const current = readStore();
    const nextState = mergeLegacyReviews(current, legacyReviews);
    if (nextState !== current) {
      writeStore(nextState);
    }
    res.json({ state: nextState });
  });

  app.post('/api/reset', (req, res) => {
    const { passcode } = req.body ?? {};
    if (!verifyResetPasscode(passcode)) {
      res.status(403).json({ error: 'Mật mã không đúng.' });
      return;
    }

    const current = readStore();
    const nextState: PersistedState = {
      ...current,
      players: {},
      reviews: [],
      banned: [],
      gateOpen: true,
    };
    writeStore(nextState);
    res.json({ state: nextState });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chemiverse server running at http://localhost:${PORT}`);
  });
}

startServer();
