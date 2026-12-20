# Tests

Unit tests use Node.js's built-in test runner (`node:test` and `node:assert/strict`) with zero extra test dependencies.

## Running tests

```bash
npm test
```

## How TypeScript imports work

`tests/register-ts.mjs` uses `node:module`'s `registerHooks` to resolve `@/*` path aliases and extensionless relative imports in `src/` directly under Node.js 24's built-in type stripping.

## Current coverage (Day 1)

- `tests/mappers.test.mjs` — SQLite row-to-domain mappers and difficulty validation.
- `tests/migrations.test.mjs` — migration validation, `PRAGMA foreign_keys = ON`, and ascending migration execution.
- `tests/flashcardService.test.mjs` — service module metadata, unconfigured database error handling, input validation, and repository delegation.
