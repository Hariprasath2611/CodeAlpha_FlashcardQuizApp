export { DatabaseNotConfiguredError, getDatabaseStatus } from './database';
export {
  isFlashcardDifficulty,
  mapDeckRowToDomain,
  mapFlashcardRowToDomain,
  type DeckRow,
  type FlashcardRow,
} from './mappers';
export {
  DATABASE_MIGRATIONS,
  runPendingMigrations,
  validateMigrations,
  type MigrationRunResult,
} from './migrations';
export {
  CREATE_DECKS_TABLE_SQL,
  CREATE_FLASHCARDS_DECK_INDEX_SQL,
  CREATE_FLASHCARDS_TABLE_SQL,
  DATABASE_TABLES,
  ENABLE_FOREIGN_KEYS_SQL,
} from './schema';
export type { DeckRepository, FlashcardRepository } from './repositories';
