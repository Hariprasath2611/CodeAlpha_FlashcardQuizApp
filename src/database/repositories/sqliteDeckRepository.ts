import type { CreateDeckInput, DatabaseClient, FlashcardDeck, UpdateDeckInput } from '@/types';
import { generateId, getIsoTimestamp, isBlank } from '@/utils';

import { DuplicateEntityError, EntityNotFoundError } from '../errors';
import { mapDeckRowToDomain, type DeckRow } from '../mappers';
import { DATABASE_TABLES, ENABLE_FOREIGN_KEYS_SQL } from '../schema';
import type { DeckRepository } from './deckRepository';

interface SqlDeckRow extends DeckRow, Record<string, unknown> {}

const SELECT_DECKS_WITH_COUNTS_SQL = `
SELECT
  d.id,
  d.title,
  d.description,
  d.created_at,
  d.updated_at,
  COUNT(f.id) AS card_count
FROM ${DATABASE_TABLES.DECKS} d
LEFT JOIN ${DATABASE_TABLES.FLASHCARDS} f ON f.deck_id = d.id
GROUP BY d.id
ORDER BY d.updated_at DESC, d.title ASC;
`.trim();

const SELECT_DECK_BY_ID_SQL = `
SELECT
  d.id,
  d.title,
  d.description,
  d.created_at,
  d.updated_at,
  COUNT(f.id) AS card_count
FROM ${DATABASE_TABLES.DECKS} d
LEFT JOIN ${DATABASE_TABLES.FLASHCARDS} f ON f.deck_id = d.id
WHERE d.id = ?
GROUP BY d.id;
`.trim();

const CHECK_DUPLICATE_TITLE_SQL = `
SELECT id
FROM ${DATABASE_TABLES.DECKS}
WHERE LOWER(title) = LOWER(?)
LIMIT 1;
`.trim();

const CHECK_DUPLICATE_TITLE_EXCLUDING_ID_SQL = `
SELECT id
FROM ${DATABASE_TABLES.DECKS}
WHERE LOWER(title) = LOWER(?) AND id != ?
LIMIT 1;
`.trim();

const INSERT_DECK_SQL = `
INSERT INTO ${DATABASE_TABLES.DECKS} (id, title, description, created_at, updated_at)
VALUES (?, ?, ?, ?, ?);
`.trim();

const UPDATE_DECK_SQL = `
UPDATE ${DATABASE_TABLES.DECKS}
SET title = ?, description = ?, updated_at = ?
WHERE id = ?;
`.trim();

const DELETE_DECK_SQL = `
DELETE FROM ${DATABASE_TABLES.DECKS}
WHERE id = ?;
`.trim();

export function createSqliteDeckRepository(client: DatabaseClient): DeckRepository {
  return {
    async getAllDecks(): Promise<readonly FlashcardDeck[]> {
      const rows = await client.query<SqlDeckRow>(SELECT_DECKS_WITH_COUNTS_SQL);
      return rows.map((row) => mapDeckRowToDomain(row));
    },

    async getDeckById(deckId: string): Promise<FlashcardDeck | null> {
      const normalizedId = deckId.trim();
      if (isBlank(normalizedId)) {
        return null;
      }

      const row = await client.queryOne<SqlDeckRow>(SELECT_DECK_BY_ID_SQL, [normalizedId]);
      return row ? mapDeckRowToDomain(row) : null;
    },

    async createDeck(input: CreateDeckInput): Promise<FlashcardDeck> {
      const title = input.title.trim();
      if (isBlank(title)) {
        throw new Error('Deck title cannot be empty.');
      }

      const description = input.description?.trim() ?? '';
      const now = getIsoTimestamp();
      const id = generateId('deck');

      return client.withTransaction(async () => {
        const duplicate = await client.queryOne<{ id: string }>(CHECK_DUPLICATE_TITLE_SQL, [
          title,
        ]);
        if (duplicate) {
          throw new DuplicateEntityError(
            'Deck',
            title,
            `A deck named "${title}" already exists.`
          );
        }

        await client.run(INSERT_DECK_SQL, [id, title, description, now, now]);

        return {
          id,
          title,
          description,
          cardCount: 0,
          createdAt: now,
          updatedAt: now,
        };
      });
    },

    async updateDeck(deckId: string, input: UpdateDeckInput): Promise<FlashcardDeck> {
      const normalizedId = deckId.trim();
      if (isBlank(normalizedId)) {
        throw new EntityNotFoundError('Deck', deckId);
      }

      return client.withTransaction(async () => {
        const existingRow = await client.queryOne<SqlDeckRow>(SELECT_DECK_BY_ID_SQL, [
          normalizedId,
        ]);
        if (!existingRow) {
          throw new EntityNotFoundError('Deck', normalizedId);
        }

        const nextTitle =
          input.title === undefined ? existingRow.title : input.title.trim();
        if (isBlank(nextTitle)) {
          throw new Error('Deck title cannot be empty.');
        }

        const nextDescription =
          input.description === undefined
            ? existingRow.description
            : input.description.trim();

        const duplicate = await client.queryOne<{ id: string }>(
          CHECK_DUPLICATE_TITLE_EXCLUDING_ID_SQL,
          [nextTitle, normalizedId]
        );
        if (duplicate) {
          throw new DuplicateEntityError(
            'Deck',
            nextTitle,
            `A deck named "${nextTitle}" already exists.`
          );
        }

        const updatedAt = getIsoTimestamp();
        await client.run(UPDATE_DECK_SQL, [
          nextTitle,
          nextDescription,
          updatedAt,
          normalizedId,
        ]);

        const existingDeck = mapDeckRowToDomain(existingRow);
        return {
          ...existingDeck,
          title: nextTitle,
          description: nextDescription,
          updatedAt,
        };
      });
    },

    async deleteDeck(deckId: string): Promise<void> {
      const normalizedId = deckId.trim();
      if (isBlank(normalizedId)) {
        throw new EntityNotFoundError('Deck', deckId);
      }

      await client.withTransaction(async () => {
        await client.execute(ENABLE_FOREIGN_KEYS_SQL);
        const result = await client.run(DELETE_DECK_SQL, [normalizedId]);
        if (result.changes === 0) {
          throw new EntityNotFoundError('Deck', normalizedId);
        }
      });
    },
  };
}
