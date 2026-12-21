import type {
  CreateFlashcardInput,
  DatabaseClient,
  Flashcard,
  FlashcardDeck,
  FlashcardDifficulty,
  UpdateFlashcardInput,
} from '@/types';
import { generateId, getIsoTimestamp, isBlank, normalizeOptionalText } from '@/utils';

import { EntityNotFoundError } from '../errors';
import {
  isFlashcardDifficulty,
  mapFlashcardRowToDomain,
  type FlashcardRow,
} from '../mappers';
import { DATABASE_TABLES, ENABLE_FOREIGN_KEYS_SQL } from '../schema';
import type { DeckRepository } from './deckRepository';
import type { FlashcardRepository } from './flashcardRepository';

interface SqlFlashcardRow extends FlashcardRow, Record<string, unknown> {}

const SELECT_CARDS_BY_DECK_SQL = `
SELECT id, deck_id, question, answer, difficulty, hint, created_at, updated_at
FROM ${DATABASE_TABLES.FLASHCARDS}
WHERE deck_id = ?
ORDER BY updated_at DESC, created_at DESC;
`.trim();

const SELECT_CARD_BY_ID_SQL = `
SELECT id, deck_id, question, answer, difficulty, hint, created_at, updated_at
FROM ${DATABASE_TABLES.FLASHCARDS}
WHERE id = ?
LIMIT 1;
`.trim();

const CHECK_DECK_EXISTS_SQL = `
SELECT id
FROM ${DATABASE_TABLES.DECKS}
WHERE id = ?
LIMIT 1;
`.trim();

const INSERT_CARD_SQL = `
INSERT INTO ${DATABASE_TABLES.FLASHCARDS}
  (id, deck_id, question, answer, difficulty, hint, created_at, updated_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?);
`.trim();

const UPDATE_CARD_SQL = `
UPDATE ${DATABASE_TABLES.FLASHCARDS}
SET question = ?, answer = ?, difficulty = ?, hint = ?, updated_at = ?
WHERE id = ?;
`.trim();

const DELETE_CARD_SQL = `
DELETE FROM ${DATABASE_TABLES.FLASHCARDS}
WHERE id = ?;
`.trim();

const DELETE_CARDS_BY_DECK_SQL = `
DELETE FROM ${DATABASE_TABLES.FLASHCARDS}
WHERE deck_id = ?;
`.trim();

const TOUCH_DECK_UPDATED_AT_SQL = `
UPDATE ${DATABASE_TABLES.DECKS}
SET updated_at = ?
WHERE id = ?;
`.trim();

export function createSqliteFlashcardRepository(
  client: DatabaseClient,
  deckRepository: DeckRepository
): FlashcardRepository {
  return {
    getDecks(): Promise<readonly FlashcardDeck[]> {
      return deckRepository.getAllDecks();
    },

    async getCardsByDeckId(deckId: string): Promise<readonly Flashcard[]> {
      const normalizedDeckId = deckId.trim();
      if (isBlank(normalizedDeckId)) {
        return [];
      }

      const rows = await client.query<SqlFlashcardRow>(SELECT_CARDS_BY_DECK_SQL, [
        normalizedDeckId,
      ]);
      return rows.map((row) => mapFlashcardRowToDomain(row));
    },

    async getCardById(cardId: string): Promise<Flashcard | null> {
      const normalizedCardId = cardId.trim();
      if (isBlank(normalizedCardId)) {
        return null;
      }

      const row = await client.queryOne<SqlFlashcardRow>(SELECT_CARD_BY_ID_SQL, [
        normalizedCardId,
      ]);
      return row ? mapFlashcardRowToDomain(row) : null;
    },

    async createCard(input: CreateFlashcardInput): Promise<Flashcard> {
      const deckId = input.deckId.trim();
      const question = input.question.trim();
      const answer = input.answer.trim();
      const hint = normalizeOptionalText(input.hint);
      const difficulty: FlashcardDifficulty = input.difficulty ?? 'medium';

      if (isBlank(deckId)) {
        throw new EntityNotFoundError('Deck', input.deckId);
      }
      if (isBlank(question) || isBlank(answer)) {
        throw new Error('Flashcard question and answer cannot be empty.');
      }
      if (!isFlashcardDifficulty(difficulty)) {
        throw new Error(`Invalid flashcard difficulty "${String(difficulty)}".`);
      }

      const id = generateId('card');
      const now = getIsoTimestamp();

      return client.withTransaction(async () => {
        await client.execute(ENABLE_FOREIGN_KEYS_SQL);

        const deckExists = await client.queryOne<{ id: string }>(CHECK_DECK_EXISTS_SQL, [
          deckId,
        ]);
        if (!deckExists) {
          throw new EntityNotFoundError('Deck', deckId);
        }

        await client.run(INSERT_CARD_SQL, [
          id,
          deckId,
          question,
          answer,
          difficulty,
          hint ?? null,
          now,
          now,
        ]);
        await client.run(TOUCH_DECK_UPDATED_AT_SQL, [now, deckId]);

        return {
          id,
          deckId,
          question,
          answer,
          difficulty,
          hint,
          createdAt: now,
          updatedAt: now,
        };
      });
    },

    async updateCard(cardId: string, input: UpdateFlashcardInput): Promise<Flashcard> {
      const normalizedCardId = cardId.trim();
      if (isBlank(normalizedCardId)) {
        throw new EntityNotFoundError('Flashcard', cardId);
      }

      return client.withTransaction(async () => {
        const existingRow = await client.queryOne<SqlFlashcardRow>(SELECT_CARD_BY_ID_SQL, [
          normalizedCardId,
        ]);
        if (!existingRow) {
          throw new EntityNotFoundError('Flashcard', normalizedCardId);
        }

        const existingCard = mapFlashcardRowToDomain(existingRow);

        const nextQuestion =
          input.question === undefined ? existingCard.question : input.question.trim();
        const nextAnswer =
          input.answer === undefined ? existingCard.answer : input.answer.trim();

        if (isBlank(nextQuestion) || isBlank(nextAnswer)) {
          throw new Error('Flashcard question and answer cannot be empty.');
        }

        const nextDifficulty =
          input.difficulty === undefined ? existingCard.difficulty : input.difficulty;
        if (!isFlashcardDifficulty(nextDifficulty)) {
          throw new Error(`Invalid flashcard difficulty "${String(nextDifficulty)}".`);
        }

        const hasHintUpdate = Object.prototype.hasOwnProperty.call(input, 'hint');
        const nextHint = hasHintUpdate
          ? normalizeOptionalText(input.hint)
          : existingCard.hint;

        const updatedAt = getIsoTimestamp();

        await client.run(UPDATE_CARD_SQL, [
          nextQuestion,
          nextAnswer,
          nextDifficulty,
          nextHint ?? null,
          updatedAt,
          normalizedCardId,
        ]);
        await client.run(TOUCH_DECK_UPDATED_AT_SQL, [updatedAt, existingCard.deckId]);

        return {
          ...existingCard,
          question: nextQuestion,
          answer: nextAnswer,
          difficulty: nextDifficulty,
          hint: nextHint,
          updatedAt,
        };
      });
    },

    async deleteCard(cardId: string): Promise<void> {
      const normalizedCardId = cardId.trim();
      if (isBlank(normalizedCardId)) {
        throw new EntityNotFoundError('Flashcard', cardId);
      }

      await client.withTransaction(async () => {
        const existingRow = await client.queryOne<SqlFlashcardRow>(SELECT_CARD_BY_ID_SQL, [
          normalizedCardId,
        ]);
        if (!existingRow) {
          throw new EntityNotFoundError('Flashcard', normalizedCardId);
        }

        await client.run(DELETE_CARD_SQL, [normalizedCardId]);
        await client.run(TOUCH_DECK_UPDATED_AT_SQL, [getIsoTimestamp(), existingRow.deck_id]);
      });
    },

    async deleteCardsByDeckId(deckId: string): Promise<number> {
      const normalizedDeckId = deckId.trim();
      if (isBlank(normalizedDeckId)) {
        throw new EntityNotFoundError('Deck', deckId);
      }

      return client.withTransaction(async () => {
        const deckExists = await client.queryOne<{ id: string }>(CHECK_DECK_EXISTS_SQL, [
          normalizedDeckId,
        ]);
        if (!deckExists) {
          throw new EntityNotFoundError('Deck', normalizedDeckId);
        }

        const result = await client.run(DELETE_CARDS_BY_DECK_SQL, [normalizedDeckId]);
        if (result.changes > 0) {
          await client.run(TOUCH_DECK_UPDATED_AT_SQL, [getIsoTimestamp(), normalizedDeckId]);
        }
        return result.changes;
      });
    },
  };
}
