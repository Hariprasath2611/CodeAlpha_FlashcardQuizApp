import * as SQLite from 'expo-sqlite';

import type { DatabaseClient, DatabaseRunResult, SqlParameter } from '@/types';

import { ENABLE_FOREIGN_KEYS_SQL } from './schema';

export function createExpoSqliteClient(database: SQLite.SQLiteDatabase): DatabaseClient {
  let transactionQueue: Promise<void> = Promise.resolve();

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

    withTransaction<Result>(task: () => Promise<Result>): Promise<Result> {
      const executeTransaction = async (): Promise<Result> => {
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
        }
      };

      const nextTransaction = transactionQueue.then(
        executeTransaction,
        executeTransaction
      );
      transactionQueue = nextTransaction.then(
        () => undefined,
        () => undefined
      );
      return nextTransaction;
    },

    async close(): Promise<void> {
      await transactionQueue;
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
