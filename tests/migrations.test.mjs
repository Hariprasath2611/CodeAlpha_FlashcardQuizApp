import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DATABASE_MIGRATIONS,
  ENABLE_FOREIGN_KEYS_SQL,
  runPendingMigrations,
  validateMigrations,
} from '@/database';

function createMockDatabaseClient() {
  const executedStatements = [];

  return {
    executedStatements,
    async execute(sql) {
      executedStatements.push(sql);
    },
    async query() {
      return [];
    },
    async close() {},
  };
}

describe('database migrations', () => {
  it('has valid built-in migrations', () => {
    assert.doesNotThrow(() => validateMigrations(DATABASE_MIGRATIONS));
  });

  it('rejects duplicate or invalid migration versions', () => {
    assert.throws(
      () =>
        validateMigrations([
          { version: 1, name: 'first', statements: [] },
          { version: 1, name: 'duplicate', statements: [] },
        ]),
      /Duplicate migration version 1/
    );

    assert.throws(
      () => validateMigrations([{ version: 0, name: 'zero', statements: [] }]),
      /positive integers/
    );
  });

  it('enables foreign keys and runs pending migrations in ascending order', async () => {
    const client = createMockDatabaseClient();
    const migrations = [
      { version: 3, name: 'third', statements: ['SQL_3'] },
      { version: 1, name: 'first', statements: ['SQL_1'] },
      { version: 2, name: 'second', statements: ['SQL_2'] },
    ];

    const result = await runPendingMigrations(client, 1, migrations);

    assert.deepEqual(result, {
      fromVersion: 1,
      toVersion: 3,
      appliedVersions: [2, 3],
    });
    assert.deepEqual(client.executedStatements, [
      ENABLE_FOREIGN_KEYS_SQL,
      'SQL_2',
      'SQL_3',
    ]);
  });

  it('keeps the current version when no migrations are pending', async () => {
    const client = createMockDatabaseClient();
    const result = await runPendingMigrations(client, 1, DATABASE_MIGRATIONS);

    assert.deepEqual(result, {
      fromVersion: 1,
      toVersion: 1,
      appliedVersions: [],
    });
    assert.deepEqual(client.executedStatements, [ENABLE_FOREIGN_KEYS_SQL]);
  });
});
