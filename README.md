# Flashcard Quiz (`CodeAlpha_FlashcardQuizApp`)

A React Native + Expo + TypeScript mobile study app built for the **CodeAlpha App Development Internship**.

- **Day 1**: Project initialization, Expo Router navigation, strict TypeScript, feature-based architecture, error boundary, and unit test setup.
- **Day 2**: Persistent SQLite storage (`expo-sqlite`), deck & flashcard repositories, validated CRUD services, full deck and flashcard CRUD screens, and real SQLite integration tests.

## Tech Stack

- **React Native** `0.88.2`
- **Expo** `~58.1.4` (Expo Go development environment)
- **Expo SQLite** `~58.0.19` (`expo-sqlite`)
- **Expo Router** `~58.1.1` (file-based navigation, typed routes, React Compiler enabled)
- **TypeScript** `~6.0.3` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`)
- **React** `19.3.0`
- **Tests**: Node.js built-in test runner (`node:test`, `node:assert/strict`) + `node:sqlite` (`DatabaseSync`) — zero extra test dependencies

## Project Structure

```text
CodeAlpha_FlashcardQuizApp/
├── assets/
├── src/
│   ├── app/                                # Expo Router file-based routes
│   │   ├── _layout.tsx                     # Root Stack navigator, theme, StatusBar, ErrorBoundary
│   │   ├── +not-found.tsx                  # Unmatched route fallback (404)
│   │   ├── index.tsx                       # Entry screen (Flashcard Quiz)
│   │   └── flashcards/
│   │       ├── index.tsx                   # Decks list route
│   │       └── [deckId].tsx                # Deck detail & flashcards route
│   ├── components/                         # Shared reusable UI primitives
│   │   ├── EmptyState.tsx
│   │   ├── PrimaryButton.tsx
│   │   ├── RouteErrorFallback.tsx
│   │   ├── ScreenContainer.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── SurfaceCard.tsx
│   │   ├── TextField.tsx
│   │   └── index.ts
│   ├── constants/
│   │   ├── app.ts
│   │   ├── theme.ts
│   │   └── index.ts
│   ├── database/                           # SQLite layer (isolated from UI)
│   │   ├── repositories/
│   │   │   ├── deckRepository.ts
│   │   │   ├── flashcardRepository.ts
│   │   │   ├── sqliteDeckRepository.ts
│   │   │   ├── sqliteFlashcardRepository.ts
│   │   │   └── index.ts
│   │   ├── database.ts                     # Singleton initialization & retry handling
│   │   ├── errors.ts                       # Typed database/entity errors
│   │   ├── mappers.ts                      # Row-to-domain mappers & difficulty guard
│   │   ├── migrations.ts                   # PRAGMA user_version transactional runner
│   │   ├── schema.ts                       # SQLite table schemas, index, PRAGMAs
│   │   ├── sqliteClient.ts                 # expo-sqlite adapter
│   │   └── index.ts
│   ├── features/
│   │   └── flashcards/
│   │       ├── components/
│   │       │   ├── DeckCard.tsx
│   │       │   ├── DeckFormModal.tsx
│   │       │   ├── FlashcardFormModal.tsx
│   │       │   ├── FlashcardItemCard.tsx
│   │       │   └── FlashcardModuleStatus.tsx
│   │       ├── screens/
│   │       │   ├── DeckDetailScreen.tsx
│   │       │   └── FlashcardsHomeScreen.tsx
│   │       ├── services/
│   │       │   ├── deckService.ts
│   │       │   ├── errorMessages.ts
│   │       │   ├── flashcardService.ts
│   │       │   └── persistence.ts
│   │       ├── types.ts
│   │       └── index.ts
│   ├── hooks/
│   │   ├── useAppDatabase.ts
│   │   ├── useColorScheme.ts
│   │   ├── useColorScheme.web.ts
│   │   ├── useTheme.ts
│   │   └── index.ts
│   ├── navigation/
│   │   ├── routes.ts
│   │   └── index.ts
│   ├── services/
│   │   └── storage/
│   ├── types/
│   │   ├── database.ts
│   │   ├── flashcard.ts
│   │   └── index.ts
│   └── utils/
│       ├── date.ts
│       ├── id.ts
│       ├── validation.ts
│       └── index.ts
├── tests/
│   ├── helpers/
│   │   └── nodeSqliteClient.mjs
│   ├── deckService.test.mjs
│   ├── flashcardService.test.mjs
│   ├── mappers.test.mjs
│   ├── migrations.test.mjs
│   ├── register-ts.mjs
│   ├── sqlitePersistence.test.mjs
│   └── README.md
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

## SQLite Architecture & Initialization

- **`src/database/sqliteClient.ts`**: Adapts `expo-sqlite` (`SQLiteDatabase`) to the `DatabaseClient` interface (`execute`, `run`, `query`, `queryOne`, `withTransaction`, `close`). Supports nested transaction participation cleanly.
- **`src/database/database.ts`**: Safe singleton `initializeDatabase()` that:
  - Opens `flashcard_quiz.db` lazily via dynamic `import('./sqliteClient')` so Node.js tests stay decoupled from native modules.
  - Deduplicates concurrent initialization requests.
  - Enables `PRAGMA foreign_keys = ON`.
  - Runs pending migrations tracked via `PRAGMA user_version` inside transactions without destructive resets.
  - Captures failures cleanly (`DatabaseInitializationError`) and allows retry via `useAppDatabase()`.
- **`src/database/errors.ts`**: Typed errors (`DatabaseNotConfiguredError`, `DatabaseInitializationError`, `EntityNotFoundError`, `DuplicateEntityError`).

## Repository Responsibilities

- **`sqliteDeckRepository`**: Parameterized CRUD for `decks` with live `COUNT(f.id)` card counts, case-insensitive duplicate title checks, transactional updates/deletes, and automatic cascade delete of child flashcards via foreign-key constraint.
- **`sqliteFlashcardRepository`**: Parameterized CRUD for `flashcards` plus `deleteCardsByDeckId`, validating deck existence inside transactions, updating parent deck `updated_at` timestamps atomically, and preserving or clearing optional `hint` values accurately.

## Day 2 CRUD Features

- **Deck management** (`FlashcardsHomeScreen`):
  - Displays all saved decks with card counts.
  - Add new deck (`DeckFormModal`) with title and optional description.
  - Edit existing deck details with inline validation and duplicate detection.
  - Delete deck with confirmation alert stating how many flashcards will also be removed.
- **Flashcard management** (`DeckDetailScreen`):
  - Displays flashcards belonging to the selected deck.
  - Add flashcard (`FlashcardFormModal`) with question, answer, difficulty (`Easy`, `Medium`, `Hard`), and optional hint.
  - Edit existing flashcard details.
  - Delete single flashcard or clear all flashcards in a deck with confirmation alerts.
  - Loading, empty, missing-deck, and recoverable error states throughout.

No raw SQL exists inside UI screens. Interactive card flipping, quiz mode, and scoring are intentionally excluded from Day 2.

## Commands

```bash
npm install
npx expo start                       # Start Metro bundler for Expo Go
npm run android                      # Launch on connected Android device/emulator
npm run typecheck                    # Run tsc --noEmit
npm test                             # Run all unit & SQLite integration tests
npx expo install --check             # Verify Expo SDK dependency compatibility
npx expo export --platform android   # Verify Android Hermes bundle export
```

## Physical Android Verification Checklist (Expo Go)

1. Ensure **Expo Go** on your Android phone supports **Expo SDK 58**.
2. Run `npx expo start` and scan the QR code in Expo Go.
3. Verify the **Flashcard Quiz** entry screen launches and tap **Manage Flashcard Decks**.
4. Verify the empty state displays cleanly on first run.
5. Create a new deck (and try creating a duplicate title to verify validation feedback).
6. Open the deck, add flashcards with `Easy`, `Medium`, and `Hard` difficulties (with and without hints).
7. Edit a flashcard (change question, answer, difficulty, or hint) and verify updates.
8. Close Expo Go completely, reopen the app, and verify all decks and flashcards persist.
9. Delete a single flashcard, then return to the deck list and verify the card count updated.
10. Edit the deck title/description, then delete the deck and confirm the deletion alert works and data is removed.
