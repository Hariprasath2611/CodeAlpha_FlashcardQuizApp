# Flashcard Quiz (`CodeAlpha_FlashcardQuizApp`)

A React Native + Expo + TypeScript mobile study app built for the **CodeAlpha App Development Internship**.

- **Day 1**: Project initialization, Expo Router navigation, strict TypeScript, feature-based architecture, error boundary, and unit test setup.
- **Day 2**: Persistent SQLite storage (`expo-sqlite`), deck & flashcard repositories, validated CRUD services, full deck and flashcard CRUD screens, and real SQLite integration tests.
- **Day 3**: Interactive flashcard study experience with animated card flipping, Show/Hide Answer toggle, Previous/Next navigation with boundary handling, progress tracking, empty/deleted-card safety, and study completion/restart flow.
- **Day 4**: Multiple-choice Quiz Mode with deck selection, existing difficulty filtering (`All Cards`, `Easy`, `Medium`, `Hard`), safe distractor generation, duplicate submission prevention, answer feedback, live scoring, and final results screen.

## Tech Stack

- **React Native** `0.88.2`
- **Expo** `~58.1.4` (Expo Go development environment)
- **Expo SQLite** `~58.0.19` (`expo-sqlite`, with Metro `.wasm` and `COOP`/`COEP` config for web)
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
│   │       ├── study/
│   │       │   └── [deckId].tsx            # Interactive study session route (Day 3)
│   │       └── quiz/
│   │           ├── index.tsx               # Quiz setup route (Day 4)
│   │           └── [deckId].tsx            # Quiz session & results route (Day 4)
│   ├── components/                         # Shared reusable UI primitives
│   ├── constants/
│   ├── database/                           # SQLite layer (isolated from UI)
│   ├── features/
│   │   └── flashcards/
│   │       ├── components/
│   │       │   ├── DeckCard.tsx
│   │       │   ├── DeckFormModal.tsx
│   │       │   ├── FlashcardFormModal.tsx
│   │       │   ├── FlashcardItemCard.tsx
│   │       │   ├── FlashcardModuleStatus.tsx
│   │       │   ├── QuizFeedbackCard.tsx
│   │       │   ├── QuizOptionButton.tsx
│   │       │   ├── QuizProgressBar.tsx
│   │       │   ├── QuizQuestionCard.tsx
│   │       │   ├── QuizResultCard.tsx
│   │       │   ├── StudyCompletionCard.tsx
│   │       │   ├── StudyControls.tsx
│   │       │   ├── StudyFlashcard.tsx
│   │       │   └── StudyProgressBar.tsx
│   │       ├── hooks/
│   │       │   ├── useQuizSession.ts
│   │       │   └── useStudySession.ts
│   │       ├── screens/
│   │       │   ├── DeckDetailScreen.tsx
│   │       │   ├── FlashcardsHomeScreen.tsx
│   │       │   ├── QuizSessionScreen.tsx
│   │       │   ├── QuizSetupScreen.tsx
│   │       │   └── StudySessionScreen.tsx
│   │       ├── services/
│   │       │   ├── deckService.ts
│   │       │   ├── errorMessages.ts
│   │       │   ├── flashcardService.ts
│   │       │   ├── persistence.ts
│   │       │   ├── quizQuestionGenerator.ts
│   │       │   ├── quizSession.ts
│   │       │   └── studySession.ts
│   │       ├── types.ts
│   │       └── index.ts
│   ├── hooks/
│   ├── navigation/
│   ├── services/
│   ├── types/
│   └── utils/
├── tests/
│   ├── helpers/
│   │   └── nodeSqliteClient.mjs
│   ├── deckService.test.mjs
│   ├── flashcardService.test.mjs
│   ├── mappers.test.mjs
│   ├── migrations.test.mjs
│   ├── quizSession.test.mjs
│   ├── register-ts.mjs
│   ├── sqlitePersistence.test.mjs
│   ├── studySession.test.mjs
│   └── README.md
├── app.json
├── metro.config.js
├── package.json
├── tsconfig.json
└── README.md
```

## Architecture & Data Flow

- **Database layer (`src/database/`)**: `expo-sqlite` adapted behind `DatabaseClient` with singleton initialization, `PRAGMA foreign_keys = ON`, transactional `PRAGMA user_version` migrations, parameterized repositories (`sqliteDeckRepository`, `sqliteFlashcardRepository`), and typed errors.
- **Pure logic modules (`src/features/flashcards/services/`)**:
  - `studySession.ts` — pure immutable study-session state machine (Day 3).
  - `quizQuestionGenerator.ts` — pure difficulty counter/filter, readiness evaluator, and distractor generator using only real deck answers (prioritizing same-difficulty distractors, never inventing fake options).
  - `quizSession.ts` — pure immutable quiz state machine & scoring engine keyed by `cardId` in `submissions`, making duplicate submissions and double-counted scores impossible.
- **Hooks (`src/features/flashcards/hooks/`)**: `useStudySession` and `useQuizSession` load decks and cards exclusively through `getFlashcardPersistenceServices()`. Zero raw SQL or `expo-sqlite` imports appear inside UI routes, screens, or components.

## Day 4 — Quiz Mode, Difficulty Filter & Scoring

- **Deck selection & difficulty filtering** (`QuizSetupScreen`): Choose any deck, filter by **All Cards**, **Easy**, **Medium**, or **Hard** (showing exact counts and disabling empty filters). No fake categories were introduced.
- **Start Quiz entry points**: Available from the decks list (**Start Quiz**), each deck card (**Start Quiz**), and deck detail screen (**Start Quiz**).
- **Multiple-choice quiz** (`QuizSessionScreen`):
  - One question at a time with 2–4 real unique answer options (`A`–`D`).
  - Single selection locked once **Submit Answer** is pressed.
  - Immediate **Correct / Incorrect** feedback revealing the correct answer (`QuizFeedbackCard`).
  - **Next Question** navigation (**View Results** on final question).
  - Safe handling for empty decks, empty difficulty filters, and decks with fewer than 2 unique answers.
- **Live scoring & final results** (`QuizProgressBar`, `QuizResultCard`):
  - Tracks total questions, answered count, correct answers, incorrect answers, final score, and percentage.
  - Supports **Restart Quiz** (fresh shuffle, reset score) and **Return to Deck**.

## Commands

```bash
npm install
npx expo start --clear               # Start Metro bundler for Expo Go / Web
npm run android                      # Launch on connected Android device/emulator
npm run typecheck                    # Run tsc --noEmit
npm test                             # Run all unit & SQLite integration tests
npx expo install --check             # Verify Expo SDK dependency compatibility
npx expo export --platform android   # Verify Android Hermes bundle export
```

## Day 4 Testing Checklist (Physical Android / Expo Go)

1. Ensure **Expo Go** supports **Expo SDK 58** and run `npx expo start --clear`.
2. Open **Manage Flashcard Decks** and tap **Start Quiz** (top button or on a deck with 2+ distinct answers).
3. Test selecting different decks and difficulty filters (`All Cards`, `Easy`, `Medium`, `Hard`).
4. Confirm a deck with fewer than 2 unique answers displays a helpful message instead of crashing or showing fake options.
5. During a quiz, select an option, switch selection before submitting, then tap **Submit Answer**.
6. Verify options lock after submission, **Correct/Incorrect** feedback displays the right answer, and tapping **Submit Answer** again does not double-count.
7. Proceed through **Next Question** → **View Results** and verify total questions, correct, incorrect, score, and percentage.
8. Test **Restart Quiz** (resets score and question index) and **Return to Deck**.
9. Confirm Day 2 CRUD and Day 3 Study Mode remain intact.

## Known Limitations

- Physical Android device verification via Expo Go must be run manually on device.
- Running `npm test` prints harmless Node.js warnings (`[MODULE_TYPELESS_PACKAGE_JSON]` because `package.json` omits `"type": "module"` for Metro compatibility, and `ExperimentalWarning: SQLite` for `node:sqlite`).
