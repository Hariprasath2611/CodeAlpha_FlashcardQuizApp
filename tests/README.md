# Tests

Tests use Node.js's built-in test runner (`node:test`, `node:assert/strict`) and built-in SQLite engine (`node:sqlite`, `DatabaseSync`) with **zero extra test dependencies**.

## Running tests

```bash
npm test
```

## How TypeScript imports work

`tests/register-ts.mjs` uses `node:module`'s `registerHooks` to resolve `@/*` path aliases and extensionless relative imports in `src/` directly under Node.js 24's built-in type stripping.

## Test suites

- `tests/mappers.test.mjs` — SQLite row-to-domain mappers and difficulty guard.
- `tests/migrations.test.mjs` — migration validation, `PRAGMA foreign_keys = ON`, `PRAGMA user_version`, and ascending migration execution.
- `tests/deckService.test.mjs` — deck input validation, trimming, length checks, and unconfigured database errors.
- `tests/flashcardService.test.mjs` — flashcard input validation, trimming, unconfigured database errors, and repository delegation.
- `tests/sqlitePersistence.test.mjs` — real SQLite integration tests covering initialization, concurrent init deduplication, failure/retry recovery, full deck & flashcard CRUD, duplicate deck prevention, foreign-key cascade & constraint enforcement, `deleteCardsByDeckId`, and persistence across database close and reopen on a temporary file.
- `tests/studySession.test.mjs` — Day 3 study session state machine (initial question side, Show/Hide/Toggle answer, Next/Previous navigation, boundary clamping, side reset on navigation, progress percentage, empty deck, completion & restart, deleted/reordered card reconciliation) and real SQLite integration.
- `tests/quizSession.test.mjs` — Day 4 quiz question generation, difficulty filtering, distractor uniqueness, no fake options, empty/insufficient data handling, single option selection, duplicate submission prevention, feedback, navigation, scoring/percentage calculation, completion, restart, and real SQLite integration.
- `tests/qaRegression.test.mjs` — Day 5 QA regression tests covering serialized concurrent SQLite transactions & rollback isolation, malformed/blank-card filtering in quiz mode, rapid repeated submissions/navigation, card count formatting, study-mode deletion/clear edge cases, and a full end-to-end CRUD → reopen → Study → Quiz → cascade delete flow.
