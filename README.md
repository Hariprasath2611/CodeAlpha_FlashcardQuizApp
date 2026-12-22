# Flashcard Quiz (`CodeAlpha_FlashcardQuizApp`)

A React Native + Expo + TypeScript mobile study app built for the **CodeAlpha App Development Internship**.

- **Day 1**: Project initialization, Expo Router navigation, strict TypeScript, feature-based architecture, error boundary, and unit test setup.
- **Day 2**: Persistent SQLite storage (`expo-sqlite`), deck & flashcard repositories, validated CRUD services, full deck and flashcard CRUD screens, and real SQLite integration tests.
- **Day 3**: Interactive flashcard study experience with animated card flipping, Show/Hide Answer toggle, Previous/Next navigation with boundary handling, progress tracking, empty/deleted-card safety, and study completion/restart flow.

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
│   │       ├── [deckId].tsx                # Deck detail & flashcards route
│   │       └── study/
│   │           └── [deckId].tsx            # Interactive study session route (Day 3)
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
│   │       │   ├── FlashcardModuleStatus.tsx
│   │       │   ├── StudyCompletionCard.tsx
│   │       │   ├── StudyControls.tsx
│   │       │   ├── StudyFlashcard.tsx
│   │       │   └── StudyProgressBar.tsx
│   │       ├── hooks/
│   │       │   └── useStudySession.ts
│   │       ├── screens/
│   │       │   ├── DeckDetailScreen.tsx
│   │       │   ├── FlashcardsHomeScreen.tsx
│   │       │   └── StudySessionScreen.tsx
│   │       ├── services/
│   │       │   ├── deckService.ts
│   │       │   ├── errorMessages.ts
│   │       │   ├── flashcardService.ts
│   │       │   ├── persistence.ts
│   │       │   └── studySession.ts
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
│   ├── studySession.test.mjs
│   └── README.md
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

## Architecture & Data Flow

- **Database layer (`src/database/`)**: `expo-sqlite` adapted behind `DatabaseClient` with singleton initialization, `PRAGMA foreign_keys = ON`, transactional `PRAGMA user_version` migrations, parameterized repositories (`sqliteDeckRepository`, `sqliteFlashcardRepository`), and typed errors.
- **Service layer (`src/features/flashcards/services/`)**:
  - `deckService.ts` and `flashcardService.ts` validate inputs and delegate to SQLite repositories via `persistence.ts`.
  - `studySession.ts` provides a pure, immutable study-session state machine (question/answer side, boundary-clamped index navigation, side reset on card change, progress percentage, empty/deleted-card reconciliation, completion, and restart) decoupled from React Native and SQLite.
- **Hook layer (`src/features/flashcards/hooks/useStudySession.ts`)**: Loads deck and flashcards from SQLite via `getFlashcardPersistenceServices()`, reconciles updates safely on screen focus, and exposes clean UI state and actions.
- **UI layer**: Zero raw SQL inside routes, screens, or components.

## Features Implemented

### Day 2 — Deck & Flashcard CRUD
- Create, edit, list (with live card counts), and delete decks with cascade confirmation.
- Create, edit, list, delete individual flashcards, and clear all cards in a deck.
- Difficulty badges (`Easy`, `Medium`, `Hard`) and optional hints.
- Full loading, empty, missing-record, and error retry states.

### Day 3 — Interactive Flashcard Study Experience
- Launch study mode from either the deck list (**Study Deck**) or deck detail screen (**Study Deck**) when a deck has cards.
- **StudyFlashcard**: Displays question on front (with optional hint) and answer on reverse, supports smooth 3D card flip using React Native `Animated` (`useNativeDriver: true`, respects OS reduce-motion preference), scrollable content for long questions/answers, and instant side reset when switching cards so the next answer never flashes.
- **Show Answer / Hide Answer** explicit button synced with tap-to-flip.
- **StudyControls**: **Previous Card** (disabled on first card), **Next Card**, and **Finish Study** on the final card with strict boundary clamping.
- **StudyProgressBar**: Displays `Card X of Y`, percentage, and accessible horizontal progress bar.
- **StudyCompletionCard**: Clean completion state with **Study Again** and **Back to Deck** actions.
- Safe handling for empty decks, deleted/unavailable cards, loading, and database errors.
- **Out of scope (Day 4+)**: Quiz scoring, right/wrong grading, quiz statistics, and additional quiz modes.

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

## Day 3 Testing Checklist (Physical Android / Expo Go)

1. Ensure **Expo Go** supports **Expo SDK 58**.
2. Run `npx expo start` and scan the QR code on your Android phone.
3. Open a deck containing 2+ flashcards (include one long question or answer and one card with a hint) and tap **Study Deck**.
4. Confirm Card 1 starts on the **QUESTION** side, displays `Card 1 of N`, and **Previous Card** is disabled.
5. Tap **Show Answer** (and try tapping the card directly) to verify the smooth flip animation and **Hide Answer** toggle.
6. Tap **Next Card** while viewing an answer and confirm the next card starts cleanly on the **QUESTION** side without flashing the answer.
7. Scroll a long question/answer to confirm readability.
8. On the final card, tap **Finish Study**, confirm the completion screen appears, test **Study Again** (resets to Card 1 question side), and test **Back to Deck**.
9. Confirm returning to decks and all Day 2 CRUD operations (create/edit/delete deck & card) continue working normally.

## Known Limitations

- Physical Android device verification via Expo Go must be run manually on device.
- Running `npm test` prints harmless Node.js warnings (`[MODULE_TYPELESS_PACKAGE_JSON]` because `package.json` omits `"type": "module"` for Metro compatibility, and `ExperimentalWarning: SQLite` for `node:sqlite`).
