import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createNodeSqliteClient(databasePath = ':memory:') {
  const database = new DatabaseSync(databasePath);
  let transactionQueue = Promise.resolve();

  return {
    rawDatabase: database,

    async execute(sql) {
      database.exec(sql);
    },

    async run(sql, params = []) {
      const statement = database.prepare(sql);
      const result = statement.run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
      };
    },

    async query(sql, params = []) {
      const statement = database.prepare(sql);
      return statement.all(...params);
    },

    async queryOne(sql, params = []) {
      const statement = database.prepare(sql);
      const row = statement.get(...params);
      return row ?? null;
    },

    withTransaction(task) {
      const executeTransaction = async () => {
        database.exec('BEGIN TRANSACTION;');
        try {
          const result = await task();
          database.exec('COMMIT;');
          return result;
        } catch (error) {
          try {
            database.exec('ROLLBACK;');
          } catch {
            // Preserve original error.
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

    async close() {
      await transactionQueue;
      database.close();
    },
  };
}

export function createTempDbFixture() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'flashcard-quiz-test-'));
  const filePath = path.join(dir, 'test.db');
  return {
    filePath,
    cleanup() {
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
