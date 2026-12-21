export {
  closeDatabase,
  getDatabaseClient,
  getDatabaseStatus,
  initializeDatabase,
  type DatabaseOpener,
} from './database';
export {
  DatabaseInitializationError,
  DatabaseNotConfiguredError,
  DuplicateEntityError,
  EntityNotFoundError,
} from './errors';
export {
  isFlashcardDifficulty,
  mapDeckRowToDomain,
  mapFlashcardRowToDomain,
  type DeckRow,
  type FlashcardRow,
} from './mappers';
export {
  DATABASE_MIGRATIONS,
  getCurrentSchemaVersion,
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
  SCHEMA_VERSION_QUERY_SQL,
  buildSetUserVersionSql,
} from './schema';
export {
  createSqliteDeckRepository,
  createSqliteFlashcardRepository,
} from './repositories';
export type { DeckRepository, FlashcardRepository } from './repositories';
