export interface DatabaseMigration {
  readonly version: number;
  readonly name: string;
  readonly statements: readonly string[];
}

export type DatabaseEngine = 'sqlite';

export interface DatabaseStatus {
  readonly engine: DatabaseEngine;
  readonly databaseName: string;
  readonly schemaVersion: number;
  readonly initialized: boolean;
  readonly error?: string;
}

export type SqlParameter = string | number | boolean | null;

export interface DatabaseRunResult {
  readonly changes: number;
  readonly lastInsertRowId?: number;
}

export interface DatabaseClient {
  execute(sql: string): Promise<void>;
  run(sql: string, params?: readonly SqlParameter[]): Promise<DatabaseRunResult>;
  query<Row extends Record<string, unknown>>(
    sql: string,
    params?: readonly SqlParameter[]
  ): Promise<readonly Row[]>;
  queryOne<Row extends Record<string, unknown>>(
    sql: string,
    params?: readonly SqlParameter[]
  ): Promise<Row | null>;
  withTransaction<Result>(task: () => Promise<Result>): Promise<Result>;
  close(): Promise<void>;
}
