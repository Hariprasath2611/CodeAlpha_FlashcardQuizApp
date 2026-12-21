import {
  createSqliteDeckRepository,
  createSqliteFlashcardRepository,
  initializeDatabase,
  type DatabaseOpener,
} from '@/database';

import { createDeckService, type DeckService } from './deckService';
import { createFlashcardService, type FlashcardService } from './flashcardService';

export interface FlashcardPersistenceServices {
  readonly deckService: DeckService;
  readonly flashcardService: FlashcardService;
}

let cachedServices: FlashcardPersistenceServices | null = null;
let loadingPromise: Promise<FlashcardPersistenceServices> | null = null;

/**
 * Initializes SQLite (if not already open) and returns wired Deck and Flashcard services.
 * Safe to call repeatedly across screens.
 */
export async function getFlashcardPersistenceServices(
  opener?: DatabaseOpener
): Promise<FlashcardPersistenceServices> {
  if (cachedServices) {
    return cachedServices;
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    try {
      const client = await initializeDatabase(opener);
      const deckRepository = createSqliteDeckRepository(client);
      const flashcardRepository = createSqliteFlashcardRepository(client, deckRepository);

      const services: FlashcardPersistenceServices = {
        deckService: createDeckService(deckRepository),
        flashcardService: createFlashcardService(flashcardRepository),
      };

      cachedServices = services;
      return services;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

export function resetFlashcardPersistenceServices(): void {
  cachedServices = null;
  loadingPromise = null;
}
