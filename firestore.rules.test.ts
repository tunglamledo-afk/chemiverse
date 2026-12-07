import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules starts with global default-deny safety net', () => {
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules strictly excludes 10 Tin class on players and reviews', () => {
  const fnMatch = rulesText.match(/function isEligibleClass\(cls\)\s*\{[\s\S]*?\}/);
  assert.ok(fnMatch, 'isEligibleClass helper should exist');
  assert.equal(fnMatch[0].includes("'10 Tin'"), false);
  assert.match(rulesText, /data\.className != '10 Tin'/);
});

test('firestore.rules enforces monotonic score updates, bounded strings, and server timestamps', () => {
  assert.match(rulesText, /incoming\(\)\.compoundScore >= existing\(\)\.compoundScore/);
  assert.match(rulesText, /incoming\(\)\.mineScore >= existing\(\)\.mineScore/);
  assert.match(rulesText, /incoming\(\)\.reflexScore >= existing\(\)\.reflexScore/);
  assert.match(rulesText, /data\.comment\.size\(\) <= 300/);
  assert.match(rulesText, /data\.rating is int && data\.rating >= 1 && data\.rating <= 5/);
  assert.match(rulesText, /match \/reviews\/\{reviewDocId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
});

test('firestore.rules protects meta/resetProof as write-only and verifies SHA-256 digest atomically', () => {
  assert.match(rulesText, /match \/meta\/\{metaId\}/);
  assert.match(rulesText, /metaId == 'arena'/);
  assert.match(rulesText, /hasValidResetProofAfter/);
  assert.match(rulesText, /hashing\.sha256/);
  assert.match(rulesText, /allow delete: if false;/);
});
