import { APP_CONFIG } from '@/constants';
import type { DatabaseStatus } from '@/types';

import { DATABASE_MIGRATIONS } from './migrations';

/**
 * Thrown when persistence operations are invoked before a SQLite driver
 * (e.g., expo-sqlite) is wired up in a subsequent milestone.
 */
export class DatabaseNotConfiguredError extends Error {
  constructor(operation: string) {
    super(
      `Database operation "${operation}" is unavailable because SQLite is not yet configured.`
    );
    this.name = 'DatabaseNotConfiguredError';
  }
}

export function getDatabaseStatus(): DatabaseStatus {
  const latestMigration = DATABASE_MIGRATIONS[DATABASE_MIGRATIONS.length - 1];

  return {
    engine: 'sqlite-planned',
    databaseName: APP_CONFIG.database.name,
    schemaVersion: latestMigration?.version ?? APP_CONFIG.database.schemaVersion,
    initialized: false,
  };
}
