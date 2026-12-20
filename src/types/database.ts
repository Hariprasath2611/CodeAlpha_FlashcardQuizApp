export interface DatabaseMigration {
  readonly version: number;
  readonly name: string;
  readonly statements: readonly string[];
}

export type DatabaseEngine = 'sqlite-planned';

export interface DatabaseStatus {
  readonly engine: DatabaseEngine;
  readonly databaseName: string;
  readonly schemaVersion: number;
  readonly initialized: boolean;
}

export type SqlParameter = string | number | boolean | null;

export interface DatabaseClient {
  execute(sql: string, params?: readonly SqlParameter[]): Promise<void>;
  query<Row extends Record<string, unknown>>(
    sql: string,
    params?: readonly SqlParameter[]
  ): Promise<readonly Row[]>;
  close(): Promise<void>;
}
