/**
 * Thrown when persistence operations are invoked before SQLite is initialized.
 */
export class DatabaseNotConfiguredError extends Error {
  constructor(operation: string) {
    super(
      `Database operation "${operation}" is unavailable because SQLite is not yet initialized.`
    );
    this.name = 'DatabaseNotConfiguredError';
  }
}

/**
 * Thrown when opening or migrating the SQLite database fails.
 */
export class DatabaseInitializationError extends Error {
  readonly causeError?: unknown;

  constructor(message: string, causeError?: unknown) {
    super(message);
    this.name = 'DatabaseInitializationError';
    this.causeError = causeError;
  }
}

/**
 * Thrown when a requested entity does not exist in storage.
 */
export class EntityNotFoundError extends Error {
  readonly entityType: string;
  readonly entityId: string;

  constructor(entityType: string, entityId: string) {
    super(`${entityType} with id "${entityId}" was not found.`);
    this.name = 'EntityNotFoundError';
    this.entityType = entityType;
    this.entityId = entityId;
  }
}

/**
 * Thrown when attempting to create or rename an entity to a duplicate value.
 */
export class DuplicateEntityError extends Error {
  readonly entityType: string;
  readonly identifier: string;

  constructor(entityType: string, identifier: string, message?: string) {
    super(message ?? `${entityType} "${identifier}" already exists.`);
    this.name = 'DuplicateEntityError';
    this.entityType = entityType;
    this.identifier = identifier;
  }
}
