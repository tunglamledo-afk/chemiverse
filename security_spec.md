# Security Specification — Chemiverse Firestore Rules

## 1. Data Invariants
1. **Default-Deny Catch-All:** Every undefined path in `/databases/{database}/documents` is denied for all reads and writes.
2. **Path ID Hardening:** Single-document rules validate `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
3. **Eligible Class Enforcement & 10 Tin Exclusion:** `players/{playerDocId}` strictly restricts `className` to the 16 eligible classes (`10 Tin` is rejected at rule level).
4. **Monotonic High Scores:** On `update` to `players/{playerDocId}`, `compoundScore`, `mineScore`, and `reflexScore` can never decrease (`incoming().*Score >= existing().*Score`), and immutable identity fields (`epoch`, `playerKey`, `name`, `className`) cannot be altered.
5. **Bounded Sizes & Strict Keys:** Every write enforces `keys().hasAll(...)` + `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, bounded string lengths (`name <= 60`, `comment <= 300`, `playerKey <= 140`), valid score ranges (`0..100000`), valid star ratings (`1..5`), and `request.time` server timestamp equality.
6. **Passcode-Guarded Atomic Reset:** `meta/resetProof` is strictly write-only (`allow read, delete: if false`) and requires `hashing.sha256(incoming().passcode.toUtf8()).toHexString().lower()` to equal the SHA-256 digest of the reset passcode. `meta/arena` updates require an atomic batch with `meta/resetProof` via `getAfter(...)` and strict `epoch == existing().epoch + 1` increment.
7. **No Unauthenticated Deletes:** `allow delete: if false` across all collections.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on `players` create:** `{ ..., isAdmin: true }` -> rejected by `hasOnly`.
2. **10 Tin Class Injection on `players` create:** `{ ..., className: "10 Tin" }` -> rejected by `isEligibleClass`.
3. **Score Downgrade / Tampering on `players` update:** `{ compoundScore: 0 }` when `existing.compoundScore == 120` -> rejected by monotonic check.
4. **Identity Rename on `players` update:** `{ name: "Hacker" }` -> rejected by `affectedKeys().hasOnly(...)` + immutability.
5. **Oversized String DoS on `reviews` create:** `comment` of 301+ chars -> rejected by `comment.size() <= 300`.
6. **Out-of-Range Rating on `reviews` create:** `rating: 6` or `rating: 0` -> rejected by `rating >= 1 && rating <= 5`.
7. **Spoofed Timestamp on `players`/`reviews`:** `updatedAt` set to a client past timestamp instead of `request.time` -> rejected by `== request.time`.
8. **Unauthorized Epoch Reset on `meta/arena`:** updating `meta/arena` with `epoch: 2` without valid `meta/resetProof` in the same batch -> rejected by `getAfter(...)`.
9. **Wrong Passcode on `meta/resetProof`:** writing `passcode: "123456"` -> rejected by SHA-256 digest check.
10. **Reading `meta/resetProof`:** `getDoc(doc(db, 'meta', 'resetProof'))` -> rejected by `allow read: if false`.
11. **Path ID Poisoning:** writing to `players/invalid.id$with!chars` or >128 chars -> rejected by `isValidId`.
12. **Client-Side Document Deletion:** `deleteDoc(doc(db, 'players', '...'))` -> rejected by `allow delete: if false`.
