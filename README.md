# Flashcard Quiz (`CodeAlpha_FlashcardQuizApp`)

A production-structured React Native + Expo + TypeScript mobile application built for **Project 1 (Days 1–5)** of the **CodeAlpha App Development Internship**.

Users can create and organize persistent flashcard decks, manage questions and answers with difficulty levels and optional hints, study interactively with smooth 3D card flipping, and test their recall with multiple-choice quizzes and live scoring.

## Project Milestones

- **Day 1**: Project initialization, Expo Router navigation, strict TypeScript, feature-based architecture, error boundary, and unit test setup.
- **Day 2**: Persistent SQLite storage (`expo-sqlite`), deck & flashcard repositories, validated CRUD services, full deck and flashcard CRUD screens, and real SQLite integration tests.
- **Day 3**: Interactive flashcard Study Mode with animated card flipping, Show/Hide Answer toggle, Previous/Next navigation with boundary handling, progress tracking, deleted-card reconciliation, and completion/restart flow.
- **Day 4**: Multiple-choice Quiz Mode with deck selection, existing difficulty filtering (`All Cards`, `Easy`, `Medium`, `Hard`), safe distractor generation, duplicate submission prevention, answer feedback, live scoring, and final results screen.
- **Day 5**: Final integration audit, serialized SQLite transaction queue, async race & rapid-tap guards, blank-card filtering in quiz mode, animation cleanup, regression/E2E test suite (50 tests), and release documentation.

## Features

### Deck & Flashcard Management (CRUD)
- Create, edit, list (with live card counts), and delete decks with cascade confirmation.
- Add, edit, list, and delete individual flashcards, or clear all cards in a deck.
- Supports difficulty levels (`Easy`, `Medium`, `Hard`) and optional study hints.
- Duplicate deck title prevention (case-insensitive), inline form validation, rapid-tap protection, and smooth refreshes without jarring full-screen spinners.
- Full persistence across app restarts using local SQLite storage.

### Interactive Study Mode
- Launch via **Study Deck** from the deck list or deck detail screen.
- Displays question on front (with difficulty badge and optional hint) and answer on reverse.
- Smooth native-driver 3D flip animation (`Animated`, respects OS reduce-motion preference) plus explicit **Show Answer / Hide Answer** toggle.
- Scrollable card bodies keep long questions and answers readable on small Android screens.
- Resets instantly to the question side on card change so the next answer never flashes.
- **Previous Card**, **Next Card**, and **Finish Study** controls with strict first/last boundary clamping.
- Progress bar (`Card X of Y`, percentage) and completion card with **Study Again** and **Back to Deck**.
- Safely handles empty decks and cards deleted or reordered while returning to a session.

### Quiz Mode & Scoring
- Launch via **Start Quiz** (deck list, deck card, or deck detail screen).
- Select any saved deck and filter by **All Cards**, **Easy**, **Medium**, or **Hard** (showing exact counts and disabling empty filters).
- Generates 2–4 unique multiple-choice answer options (`A`–`D`) exclusively from real deck flashcards—prioritizing same-difficulty distractors and never inventing fake answers.
- Blocks quiz start gracefully when a deck is empty or has fewer than 2 distinct answers (with direct links to add cards or pick another deck).
- Single option selection locked on **Submit Answer**; prevents duplicate submissions and double-counted scores mathematically.
- Immediate **Correct! / Incorrect** feedback revealing the correct answer.
- Live progress bar (`Question X of Y`, `Score: C/A`) and final results card showing percentage, final score, total questions, correct count, incorrect count, **Restart Quiz**, and **Return to Deck**.

## Technology Stack

- **React Native** `0.88.2`
- **Expo** `~58.1.4` (Expo Go development environment)
- **Expo SQLite** `~58.0.19` (`expo-sqlite`, with Metro `.wasm` & `COOP`/`COEP` config for web)
- **Expo Router** `~58.1.1` (file-based navigation, typed routes, React Compiler enabled)
- **TypeScript** `~6.0.3` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`)
- **React** `19.3.0`
- **Automated Testing**: Node.js built-in test runner (`node:test`, `node:assert/strict`) + built-in SQLite (`node:sqlite`, `DatabaseSync`) — zero extra test dependencies

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Hariprasath2611/CodeAlpha_FlashcardQuizApp.git
   cd CodeAlpha_FlashcardQuizApp
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

## Development & Verification Commands

```bash
npx expo start --clear                          # Start Metro bundler for Expo Go / Web
npm run android                                 # Launch on connected Android device or emulator
npm run typecheck                               # Strict TypeScript compilation check
npm test                                        # Run all 50 unit, integration & E2E tests
npx expo install --check                        # Verify Expo SDK dependency compatibility
EXPO_NO_TELEMETRY=1 npx expo export --platform android --clear   # Verify Android Hermes bundle
```

## Project Architecture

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
│   │       │   └── [deckId].tsx            # Interactive study session route
│   │       └── quiz/
│   │           ├── index.tsx               # Quiz setup route
│   │           └── [deckId].tsx            # Quiz session & results route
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
│   ├── database/                           # SQLite layer (isolated from UI)
│   │   ├── repositories/
│   │   │   ├── deckRepository.ts
│   │   │   ├── flashcardRepository.ts
│   │   │   ├── sqliteDeckRepository.ts
│   │   │   ├── sqliteFlashcardRepository.ts
│   │   │   └── index.ts
│   │   ├── database.ts                     # Singleton init, retry handling, status
│   │   ├── errors.ts                       # Typed database & entity errors
│   │   ├── mappers.ts                      # Row-to-domain mappers & difficulty guard
│   │   ├── migrations.ts                   # PRAGMA user_version transactional runner
│   │   ├── schema.ts                       # Tables, index, PRAGMAs
│   │   ├── sqliteClient.ts                 # expo-sqlite adapter with serialized transactions
│   │   └── index.ts
│   ├── features/
│   │   └── flashcards/
│   │       ├── components/                 # Deck, Flashcard, Study, and Quiz UI cards/modals
│   │       ├── hooks/                      # useStudySession, useQuizSession
│   │       ├── screens/                    # Home, DeckDetail, StudySession, QuizSetup, QuizSession
│   │       ├── services/                   # Pure logic, validation, formatting, persistence wiring
│   │       ├── types.ts
│   │       └── index.ts
│   ├── hooks/                              # useAppDatabase, useColorScheme, useTheme
│   ├── navigation/                         # Typed route constants & helpers
│   ├── services/
│   ├── types/
│   └── utils/
├── tests/                                  # 50 automated tests across 12 suites
├── app.json
├── metro.config.js                         # .wasm asset + COOP/COEP headers for expo-sqlite web
├── package.json
├── tsconfig.json
└── README.md
```

## SQLite Persistence Details

- Database file: `flashcard_quiz.db` (`PRAGMA user_version = 1`).
- Tables:
  - `decks`: `id`, `title`, `description`, `created_at`, `updated_at`
  - `flashcards`: `id`, `deck_id` (`REFERENCES decks(id) ON DELETE CASCADE`), `question`, `answer`, `difficulty`, `hint`, `created_at`, `updated_at`
  - Index: `idx_flashcards_deck_id` on `flashcards(deck_id)`
- Safety guarantees:
  - `PRAGMA foreign_keys = ON` enforced per connection.
  - Serialized transaction queue inside `sqliteClient.ts` prevents interleaved `BEGIN`/`COMMIT` races across concurrent async writes.
  - Parameterized SQL statements everywhere; zero raw SQL inside UI routes, screens, or components.
  - Lazy dynamic import of `expo-sqlite` keeps Node.js tests decoupled from native Expo modules.
  - Non-destructive migrations and retryable initialization errors (`DatabaseInitializationError`).

## Automated Testing Summary

Run `npm test` to execute all **50 tests across 12 suites**:
- `tests/deckService.test.mjs` — deck validation, trimming, length checks, unconfigured DB guard
- `tests/flashcardService.test.mjs` — flashcard validation, trimming, unconfigured DB guard
- `tests/mappers.test.mjs` — SQLite row-to-domain mapping & difficulty validation
- `tests/migrations.test.mjs` — schema version checks, `PRAGMA foreign_keys`, ascending migrations
- `tests/sqlitePersistence.test.mjs` — real SQLite CRUD, duplicate deck rejection, FK cascade, close/reopen persistence, error formatting
- `tests/studySession.test.mjs` — flip/show/hide, navigation, boundary clamping, side reset, empty deck, completion/restart, deleted-card sync, SQLite integration
- `tests/quizSession.test.mjs` — difficulty filtering, unique distractors, no fake options, submission lock, duplicate score prevention, percentage calculation, completion/restart, SQLite integration
- `tests/qaRegression.test.mjs` — serialized concurrent transactions & rollback isolation, malformed blank-card filtering, rapid repeated submissions, card count formatting, deletion edge cases, full end-to-end CRUD → reopen → Study → Quiz → cascade delete flow

See [tests/README.md](tests/README.md) for details.

## Physical Android Manual QA Checklist (Expo Go)

Physical Android device verification must be performed manually using **Expo Go (SDK 58)**:

1. **Launch & Entry**: Run `npx expo start --clear`, scan QR code in Expo Go, verify **Flashcard Quiz** entry screen loads cleanly in light and dark mode.
2. **Deck CRUD**: Create a deck; attempt a duplicate title (verify error message); edit deck title/description; verify rapid double-tap on **Create Deck** creates only one record.
3. **Flashcard CRUD**: Add 4+ cards across `Easy`, `Medium`, and `Hard` (include a card with a hint and a long question/answer); edit a card; verify deleting a single card shows a confirmation dialog and updates deck card count.
4. **Persistence**: Force-close Expo Go completely, reopen the project, and confirm all decks and flashcards remain intact.
5. **Study Mode**: Start **Study Deck**, verify Card 1 starts on **QUESTION**, flip via **Show Answer** / **Hide Answer** and direct card tap, navigate Next/Previous confirming side resets cleanly, scroll long content, tap **Finish Study**, test **Study Again** and **Back to Deck**.
6. **Quiz Mode**: Open **Start Quiz**, switch decks and difficulty filters (`All Cards`, `Easy`, `Medium`, `Hard`), verify empty filters are disabled and decks with `< 2` distinct answers display the warning with **Open Deck to Add Cards**. Complete a quiz, verify selection locks after **Submit Answer**, feedback shows the correct answer, score/percentage are accurate, and test **Restart Quiz** and **Return to Deck**.
7. **Cleanup & Cascade Delete**: Delete a deck with cards, confirm the alert states the card count, and confirm both the deck and its cards are removed.

## Screenshots

No screenshots are committed yet. After completing physical Android testing, capture and save real screenshots under `docs/screenshots/` (for example):

- `home.png` — Entry screen
- `decks.png` — Deck list with counts
- `deck-detail.png` — Flashcard management screen
- `study-mode.png` — Interactive flip card during study
- `quiz-question.png` — Multiple-choice question & feedback
- `quiz-results.png` — Final score breakdown

Then reference them here using standard Markdown image links (`![Home screen](docs/screenshots/home.png)`).

## Demo Video Preparation Guide

Suggested 60–90 second screen recording flow on Android (Expo Go):

1. **0:00–0:10** — App launch (`Flashcard Quiz` entry screen) → tap **Manage Flashcard Decks**.
2. **0:10–0:30** — Create a deck, add 2–3 flashcards across different difficulties (with a hint), edit one card.
3. **0:30–0:45** — Enter **Study Deck**, flip a card to reveal/hide the answer, advance to the final card, finish and show completion state.
4. **0:45–1:10** — Start **Quiz**, filter difficulty, answer a question correctly and one incorrectly (highlighting feedback and locked selection), finish and show **Final Results**.
5. **1:10–1:20** — Force-close and reopen the app to demonstrate SQLite persistence.

## Known Limitations

- Physical Android device verification via Expo Go has not been performed inside this development environment and remains pending manual confirmation.
- Screenshots and demo video are not included yet (instructions above).
- Running `npm test` prints harmless Node.js warnings (`[MODULE_TYPELESS_PACKAGE_JSON]` because `package.json` omits `"type": "module"` for Metro compatibility, and `ExperimentalWarning: SQLite` for `node:sqlite`).
- Web builds using `expo-sqlite` require `COOP` (`same-origin`) and `COEP` (`credentialless`) HTTP headers on any production hosting server (already configured for local dev in `metro.config.js`).
