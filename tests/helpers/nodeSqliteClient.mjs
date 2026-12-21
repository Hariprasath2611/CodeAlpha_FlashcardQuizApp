import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createNodeSqliteClient(databasePath = ':memory:') {
  const database = new DatabaseSync(databasePath);
  let transactionDepth = 0;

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

    async withTransaction(task) {
      if (transactionDepth > 0) {
        transactionDepth += 1;
        try {
          return await task();
        } finally {
          transactionDepth -= 1;
        }
      }

      transactionDepth = 1;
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
      } finally {
        transactionDepth = 0;
      }
    },

    async close() {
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
