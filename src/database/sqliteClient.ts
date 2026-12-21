import * as SQLite from 'expo-sqlite';

import type { DatabaseClient, DatabaseRunResult, SqlParameter } from '@/types';

import { ENABLE_FOREIGN_KEYS_SQL } from './schema';

export function createExpoSqliteClient(database: SQLite.SQLiteDatabase): DatabaseClient {
  let transactionDepth = 0;

  return {
    async execute(sql: string): Promise<void> {
      await database.execAsync(sql);
    },

    async run(
      sql: string,
      params: readonly SqlParameter[] = []
    ): Promise<DatabaseRunResult> {
      const result = await database.runAsync(sql, [...params]);
      return {
        changes: result.changes,
        lastInsertRowId: result.lastInsertRowId,
      };
    },

    async query<Row extends Record<string, unknown>>(
      sql: string,
      params: readonly SqlParameter[] = []
    ): Promise<readonly Row[]> {
      return database.getAllAsync<Row>(sql, [...params]);
    },

    async queryOne<Row extends Record<string, unknown>>(
      sql: string,
      params: readonly SqlParameter[] = []
    ): Promise<Row | null> {
      return database.getFirstAsync<Row>(sql, [...params]);
    },

    async withTransaction<Result>(task: () => Promise<Result>): Promise<Result> {
      // Allow nested repository helpers to participate in an active transaction.
      if (transactionDepth > 0) {
        transactionDepth += 1;
        try {
          return await task();
        } finally {
          transactionDepth -= 1;
        }
      }

      transactionDepth = 1;
      await database.execAsync('BEGIN TRANSACTION;');
      try {
        const result = await task();
        await database.execAsync('COMMIT;');
        return result;
      } catch (error) {
        try {
          await database.execAsync('ROLLBACK;');
        } catch {
          // Preserve the original failure when rollback cannot run.
        }
        throw error;
      } finally {
        transactionDepth = 0;
      }
    },

    async close(): Promise<void> {
      await database.closeAsync();
    },
  };
}

export async function openExpoSqliteDatabase(databaseName: string): Promise<DatabaseClient> {
  const database = await SQLite.openDatabaseAsync(databaseName);
  const client = createExpoSqliteClient(database);
  await client.execute(ENABLE_FOREIGN_KEYS_SQL);
  return client;
}
