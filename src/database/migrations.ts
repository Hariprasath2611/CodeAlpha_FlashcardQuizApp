import type { DatabaseClient, DatabaseMigration } from '../types';

import {
  CREATE_DECKS_TABLE_SQL,
  CREATE_FLASHCARDS_DECK_INDEX_SQL,
  CREATE_FLASHCARDS_TABLE_SQL,
  ENABLE_FOREIGN_KEYS_SQL,
  SCHEMA_VERSION_QUERY_SQL,
  buildSetUserVersionSql,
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

interface UserVersionRow extends Record<string, unknown> {
  readonly user_version?: number;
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

export async function getCurrentSchemaVersion(client: DatabaseClient): Promise<number> {
  const row = await client.queryOne<UserVersionRow>(SCHEMA_VERSION_QUERY_SQL);
  const version = row?.user_version;

  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
    return 0;
  }

  return version;
}

/**
 * Executes all migrations with a version greater than currentVersion in ascending order.
 * Each migration runs inside a transaction and updates PRAGMA user_version atomically.
 */
export async function runPendingMigrations(
  client: DatabaseClient,
  currentVersion?: number,
  migrations: readonly DatabaseMigration[] = DATABASE_MIGRATIONS
): Promise<MigrationRunResult> {
  validateMigrations(migrations);

  await client.execute(ENABLE_FOREIGN_KEYS_SQL);

  const startingVersion =
    currentVersion === undefined ? await getCurrentSchemaVersion(client) : currentVersion;

  if (!Number.isInteger(startingVersion) || startingVersion < 0) {
    throw new Error(`Invalid current schema version: ${startingVersion}`);
  }

  const pending = [...migrations]
    .filter((migration) => migration.version > startingVersion)
    .sort((a, b) => a.version - b.version);

  const appliedVersions: number[] = [];

  for (const migration of pending) {
    await client.withTransaction(async () => {
      for (const statement of migration.statements) {
        await client.execute(statement);
      }
      await client.execute(buildSetUserVersionSql(migration.version));
    });
    appliedVersions.push(migration.version);
  }

  const lastApplied = appliedVersions[appliedVersions.length - 1];

  return {
    fromVersion: startingVersion,
    toVersion: lastApplied ?? startingVersion,
    appliedVersions,
  };
}
