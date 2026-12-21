export const ENABLE_FOREIGN_KEYS_SQL = 'PRAGMA foreign_keys = ON;';
export const SCHEMA_VERSION_QUERY_SQL = 'PRAGMA user_version;';

export function buildSetUserVersionSql(version: number): string {
  if (!Number.isInteger(version) || version < 0) {
    throw new Error(`Invalid SQLite user_version value: ${version}`);
  }
  return `PRAGMA user_version = ${version};`;
}

export const DATABASE_TABLES = {
  DECKS: 'decks',
  FLASHCARDS: 'flashcards',
} as const;

export const CREATE_DECKS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.DECKS} (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`.trim();

export const CREATE_FLASHCARDS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.FLASHCARDS} (
  id TEXT PRIMARY KEY NOT NULL,
  deck_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'medium',
  hint TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (deck_id) REFERENCES ${DATABASE_TABLES.DECKS}(id) ON DELETE CASCADE
);
`.trim();

export const CREATE_FLASHCARDS_DECK_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id
ON ${DATABASE_TABLES.FLASHCARDS} (deck_id);
`.trim();
