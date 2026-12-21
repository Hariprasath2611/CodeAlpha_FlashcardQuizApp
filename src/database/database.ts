import { APP_CONFIG } from '@/constants';
import type { DatabaseClient, DatabaseStatus } from '@/types';

import { DatabaseInitializationError, DatabaseNotConfiguredError } from './errors';
import { DATABASE_MIGRATIONS, runPendingMigrations } from './migrations';

export type DatabaseOpener = (databaseName: string) => Promise<DatabaseClient>;

let activeClient: DatabaseClient | null = null;
let initializationPromise: Promise<DatabaseClient> | null = null;
let currentSchemaVersion = 0;
let lastInitializationError: string | undefined;

async function defaultOpenDatabase(databaseName: string): Promise<DatabaseClient> {
  const { openExpoSqliteDatabase } = await import('./sqliteClient');
  return openExpoSqliteDatabase(databaseName);
}

/**
 * Safely opens the SQLite database once, enables foreign keys, and runs pending migrations.
 * Concurrent calls share the same initialization promise. If initialization fails, the next
 * call retries cleanly without resetting or destroying existing data.
 */
export async function initializeDatabase(
  opener: DatabaseOpener = defaultOpenDatabase,
  databaseName: string = APP_CONFIG.database.name
): Promise<DatabaseClient> {
  if (activeClient) {
    return activeClient;
  }

  if (initializationPromise) {
    return initializationPromise;
  }

  lastInitializationError = undefined;

  const pendingInit = (async () => {
    let openedClient: DatabaseClient | null = null;
    try {
      openedClient = await opener(databaseName);
      const migrationResult = await runPendingMigrations(openedClient);
      activeClient = openedClient;
      currentSchemaVersion = migrationResult.toVersion;
      lastInitializationError = undefined;
      return openedClient;
    } catch (error) {
      if (openedClient) {
        try {
          await openedClient.close();
        } catch {
          // Ignore close failures while propagating the original initialization error.
        }
      }

      const message =
        error instanceof Error ? error.message : 'Unknown SQLite initialization error.';
      lastInitializationError = message;
      throw new DatabaseInitializationError(
        `Failed to initialize database "${databaseName}": ${message}`,
        error
      );
    } finally {
      initializationPromise = null;
    }
  })();

  initializationPromise = pendingInit;
  return pendingInit;
}

export function getDatabaseClient(): DatabaseClient {
  if (!activeClient) {
    throw new DatabaseNotConfiguredError('getDatabaseClient');
  }
  return activeClient;
}

export async function closeDatabase(): Promise<void> {
  const clientToClose = activeClient;
  activeClient = null;
  initializationPromise = null;
  currentSchemaVersion = 0;

  if (clientToClose) {
    await clientToClose.close();
  }
}

export function getDatabaseStatus(): DatabaseStatus {
  const latestMigration = DATABASE_MIGRATIONS[DATABASE_MIGRATIONS.length - 1];
  const targetSchemaVersion = latestMigration?.version ?? APP_CONFIG.database.schemaVersion;

  return {
    engine: 'sqlite',
    databaseName: APP_CONFIG.database.name,
    schemaVersion: activeClient ? currentSchemaVersion : targetSchemaVersion,
    initialized: activeClient !== null,
    error: lastInitializationError,
  };
}
