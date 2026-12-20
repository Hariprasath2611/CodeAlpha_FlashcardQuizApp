import type { DatabaseClient, DatabaseMigration } from '../types';

import {
  CREATE_DECKS_TABLE_SQL,
  CREATE_FLASHCARDS_DECK_INDEX_SQL,
  CREATE_FLASHCARDS_TABLE_SQL,
  ENABLE_FOREIGN_KEYS_SQL,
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

export interface MigrationRunResult {
  readonly fromVersion: number;
  readonly toVersion: number;
  readonly appliedVersions: readonly number[];
}

export function validateMigrations(migrations: readonly DatabaseMigration[]): void {
  const seenVersions = new Set<number>();

  for (const migration of migrations) {
    if (!Number.isInteger(migration.version) || migration.version < 1) {
      throw new Error(
        `Invalid migration version "${migration.version}" for "${migration.name}". Versions must be positive integers.`
      );
    }

    if (seenVersions.has(migration.version)) {
      throw new Error(`Duplicate migration version ${migration.version} detected.`);
    }

    seenVersions.add(migration.version);
  }
}

/**
 * Executes all migrations with a version greater than currentVersion in ascending order.
 */
export async function runPendingMigrations(
  client: DatabaseClient,
  currentVersion: number,
  migrations: readonly DatabaseMigration[] = DATABASE_MIGRATIONS
): Promise<MigrationRunResult> {
  validateMigrations(migrations);

  const pending = [...migrations]
    .filter((migration) => migration.version > currentVersion)
    .sort((a, b) => a.version - b.version);

  await client.execute(ENABLE_FOREIGN_KEYS_SQL);

  const appliedVersions: number[] = [];

  for (const migration of pending) {
    for (const statement of migration.statements) {
      await client.execute(statement);
    }
    appliedVersions.push(migration.version);
  }

  const lastApplied = appliedVersions[appliedVersions.length - 1];

  return {
    fromVersion: currentVersion,
    toVersion: lastApplied ?? currentVersion,
    appliedVersions,
  };
}
