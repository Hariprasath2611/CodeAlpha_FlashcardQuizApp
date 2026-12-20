import type { DatabaseMigration } from '@/types';

import {
  CREATE_DECKS_TABLE_SQL,
  CREATE_FLASHCARDS_DECK_INDEX_SQL,
  CREATE_FLASHCARDS_TABLE_SQL,
} from './schema';

export const DATABASE_MIGRATIONS: readonly DatabaseMigration[] = [
  {
    version: 1,
    name: 'initial_flashcard_schema',
    statements: [
      CREATE_DECKS_TABLE_SQL,
      CREATE_FLASHCARDS_TABLE_SQL,
      CREATE_FLASHCARDS_DECK_INDEX_SQL,
    ],
  },
];
