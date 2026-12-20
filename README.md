# Flashcard Quiz (`CodeAlpha_FlashcardQuizApp`)

Day 1 project initialization and architecture foundation for the **Flashcard Quiz** mobile application, built as part of the CodeAlpha internship.

## Tech Stack

- **React Native** `0.88.2`
- **Expo** `~58.1.4` (Expo Go development environment)
- **Expo Router** `~58.1.1` (file-based navigation with typed routes)
- **TypeScript** `~6.0.3` (`strict` mode enabled)
- **React** `19.3.0`

## Project Structure

Expo SDK 58 uses `src/app/` as the Expo Router routes directory by default, keeping all source modules under `src/`:

```text
CodeAlpha_FlashcardQuizApp/
├── assets/
│   ├── expo.icon/
│   └── images/
├── src/
│   ├── app/                        # Expo Router file-based routes
│   │   ├── _layout.tsx             # Root Stack navigator and theme/status bar config
│   │   ├── index.tsx               # Initial entry screen (Flashcard Quiz)
│   │   └── flashcards/
│   │       └── index.tsx           # Flashcards feature route
│   ├── components/                 # Shared reusable UI components
│   │   ├── ScreenContainer.tsx
│   │   ├── SurfaceCard.tsx
│   │   └── index.ts
│   ├── constants/                  # App configuration and theme tokens
│   │   ├── app.ts
│   │   ├── theme.ts
│   │   └── index.ts
│   ├── database/                   # SQLite-ready schema, migrations, and repository contracts
│   │   ├── repositories/
│   │   │   ├── flashcardRepository.ts
│   │   │   └── index.ts
│   │   ├── database.ts
│   │   ├── migrations.ts
│   │   ├── schema.ts
│   │   └── index.ts
│   ├── features/
│   │   └── flashcards/             # Feature-based flashcards module
│   │       ├── components/
│   │       │   └── FlashcardModuleStatus.tsx
│   │       ├── screens/
│   │       │   └── FlashcardsHomeScreen.tsx
│   │       ├── services/
│   │       │   └── flashcardService.ts
│   │       ├── types.ts
│   │       └── index.ts
│   ├── hooks/                      # Shared hooks (color scheme, theme)
│   │   ├── useColorScheme.ts
│   │   ├── useColorScheme.web.ts
│   │   ├── useTheme.ts
│   │   └── index.ts
│   ├── navigation/                 # Typed route constants
│   │   ├── routes.ts
│   │   └── index.ts
│   ├── services/                   # Cross-feature service contracts (storage)
│   │   ├── storage/
│   │   │   └── index.ts
│   │   └── index.ts
│   ├── types/                      # Shared domain & database TypeScript types
│   │   ├── database.ts
│   │   ├── flashcard.ts
│   │   └── index.ts
│   └── utils/                      # Pure helper functions
│       ├── date.ts
│       ├── id.ts
│       └── index.ts
├── tests/                          # Reserved for unit & component tests
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

## Architecture Highlights

- **Strict TypeScript**: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, and `noFallthroughCasesInSwitch` are enabled in `tsconfig.json`.
- **Separation of Concerns**:
  - `src/app/` handles routing only.
  - `src/features/flashcards/screens/` and `components/` render feature UI.
  - `src/features/flashcards/services/` encapsulates business logic behind an injectable `FlashcardRepository` interface.
  - `src/database/` defines SQLite-compatible table schemas (`decks`, `flashcards`), migrations, and repository contracts ready for `expo-sqlite`.
- **Honest Day 1 Scope**: No placeholder buttons pretending to perform unfinished actions. The entry screen navigates directly to the working `/flashcards` feature route.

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

Export an Android JavaScript bundle to verify bundling:

```bash
npx expo export --platform android
```

## Testing on a Physical Android Phone (Expo Go)

1. Install **Expo Go** from the Google Play Store.
2. Run `npx expo start` in this directory.
3. Ensure your phone and development machine are on the same Wi-Fi network (or use `npx expo start --tunnel` if needed).
4. Scan the QR code shown in the terminal using Expo Go.

## Day 1 Status

- Project initialized and configured with Expo SDK 58, Expo Router, and strict TypeScript.
- Clean feature-based architecture and SQLite-ready data layer contracts created.
- Entry screen (`Flashcard Quiz`) and `/flashcards` route implemented.
- Full flashcard CRUD, quiz engine, and SQLite persistence will be built in subsequent days.
