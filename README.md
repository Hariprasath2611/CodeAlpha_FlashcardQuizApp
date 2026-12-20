# Flashcard Quiz (`CodeAlpha_FlashcardQuizApp`)

Day 1 project initialization and architecture foundation for the **Flashcard Quiz** mobile application, built as part of the CodeAlpha internship.

## Tech Stack

- **React Native** `0.88.2`
- **Expo** `~58.1.4` (Expo Go development environment)
- **Expo Router** `~58.1.1` (file-based navigation with typed routes and React Compiler enabled)
- **TypeScript** `~6.0.3` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`)
- **React** `19.3.0`
- **Tests**: Node.js built-in test runner (`node:test` and `node:assert/strict`) — zero extra test dependencies

## Project Structure

Expo SDK 58 uses `src/app/` as the Expo Router routes directory by default, keeping all routes and source modules organized under `src/`:

```text
CodeAlpha_FlashcardQuizApp/
├── assets/
│   ├── expo.icon/
│   └── images/
├── src/
│   ├── app/                              # Expo Router file-based routes
│   │   ├── _layout.tsx                   # Root Stack navigator, theme, StatusBar, ErrorBoundary
│   │   ├── +not-found.tsx                # Unmatched route fallback (404)
│   │   ├── index.tsx                     # Initial entry screen (Flashcard Quiz)
│   │   └── flashcards/
│   │       └── index.tsx                 # Flashcards feature route
│   ├── components/                       # Shared reusable UI primitives
│   │   ├── PrimaryButton.tsx
│   │   ├── RouteErrorFallback.tsx
│   │   ├── ScreenContainer.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── SurfaceCard.tsx
│   │   └── index.ts
│   ├── constants/                        # App configuration and theme tokens
│   │   ├── app.ts
│   │   ├── theme.ts
│   │   └── index.ts
│   ├── database/                         # SQLite-ready schema, mappers, migrations, repositories
│   │   ├── repositories/
│   │   │   ├── deckRepository.ts
│   │   │   ├── flashcardRepository.ts
│   │   │   └── index.ts
│   │   ├── database.ts
│   │   ├── mappers.ts
│   │   ├── migrations.ts
│   │   ├── schema.ts
│   │   └── index.ts
│   ├── features/
│   │   └── flashcards/                   # Feature-based flashcards module
│   │       ├── components/
│   │       │   └── FlashcardModuleStatus.tsx
│   │       ├── screens/
│   │       │   └── FlashcardsHomeScreen.tsx
│   │       ├── services/
│   │       │   └── flashcardService.ts
│   │       ├── types.ts
│   │       └── index.ts
│   ├── hooks/                            # Shared hooks (color scheme, theme)
│   │   ├── useColorScheme.ts
│   │   ├── useColorScheme.web.ts
│   │   ├── useTheme.ts
│   │   └── index.ts
│   ├── navigation/                       # Typed route constants
│   │   ├── routes.ts
│   │   └── index.ts
│   ├── services/                         # Cross-feature service contracts (storage)
│   │   ├── storage/
│   │   │   └── index.ts
│   │   └── index.ts
│   ├── types/                            # Shared domain & database TypeScript types
│   │   ├── database.ts
│   │   ├── flashcard.ts
│   │   └── index.ts
│   └── utils/                            # Pure helper and validation functions
│       ├── date.ts
│       ├── id.ts
│       ├── validation.ts
│       └── index.ts
├── tests/                                # Zero-dependency unit tests (Node.js test runner)
│   ├── flashcardService.test.mjs
│   ├── mappers.test.mjs
│   ├── migrations.test.mjs
│   ├── register-ts.mjs
│   └── README.md
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

## Architecture Highlights

- **Strict TypeScript**: Configured in `tsconfig.json` with strictness flags and `@/*` / `@/assets/*` path aliases.
- **Separation of Concerns**:
  - `src/app/` handles routing, root Stack layout, unmatched route fallback (`+not-found.tsx`), and root `ErrorBoundary`.
  - `src/components/` provides reusable themed primitives (`ScreenContainer`, `SurfaceCard`, `StatusBadge`, `PrimaryButton`, `RouteErrorFallback`).
  - `src/features/flashcards/screens/` and `components/` render feature UI.
  - `src/features/flashcards/services/flashcardService.ts` validates and trims inputs (`FlashcardValidationError`) before delegating to an injectable `FlashcardRepository`.
  - `src/database/` defines SQLite-compatible table schemas (`decks`, `flashcards`), `PRAGMA foreign_keys = ON`, row-to-domain mappers (`mapDeckRowToDomain`, `mapFlashcardRowToDomain`), a validated ascending migration runner (`runPendingMigrations`), and `DeckRepository` / `FlashcardRepository` contracts ready for `expo-sqlite`.
- **Honest Day 1 Scope**: No placeholder buttons pretending to perform unfinished actions. Day 1 establishes initialization, architecture, navigation, validation contracts, and tests without starting Day 2 CRUD or quiz features.

## Commands

Install dependencies:

```bash
npm install
```

Start the Expo development server (for Expo Go on Android):

```bash
npx expo start
```

Open directly on an Android emulator or connected device:

```bash
npm run android
```

Type-check the project:

```bash
npm run typecheck
```

Run unit tests (Node.js built-in test runner):

```bash
npm test
```

Export an Android Hermes bundle to verify bundling:

```bash
npx expo export --platform android
```

## Testing on a Physical Android Phone (Expo Go)

1. Install **Expo Go** from the Google Play Store (ensure compatibility with Expo SDK 58).
2. Run `npx expo start` in this directory.
3. Ensure your phone and development machine are on the same Wi-Fi network (or run `npx expo start --tunnel` if needed).
4. Scan the QR code displayed in the terminal with Expo Go.

## Day 1 Verification Summary

- `npm run typecheck` (`tsc --noEmit`): Passed with zero errors.
- `npm test`: Passed **13/13** tests across `mappers.test.mjs`, `migrations.test.mjs`, and `flashcardService.test.mjs`.
- `npx expo export --platform android --clear`: Bundled **1,164 modules** into a **2.5 MB** Hermes bytecode bundle (`.hbc`).
- Expo dev server smoke test (`expo start --offline --port 8089`): Responded `200 packager-status:running`.
- `npx expo install --check`: Dependencies are up to date for SDK 58.
- Physical Android phone testing via Expo Go: **Pending manual verification on device** (not executed in this environment).
