import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isFlashcardDifficulty,
  mapDeckRowToDomain,
  mapFlashcardRowToDomain,
} from '@/database/mappers';

describe('database mappers', () => {
  it('validates flashcard difficulty values', () => {
    assert.equal(isFlashcardDifficulty('easy'), true);
    assert.equal(isFlashcardDifficulty('medium'), true);
    assert.equal(isFlashcardDifficulty('hard'), true);
    assert.equal(isFlashcardDifficulty('extreme'), false);
    assert.equal(isFlashcardDifficulty(''), false);
  });

  it('maps a deck row to the domain model with default cardCount', () => {
    const deck = mapDeckRowToDomain({
      id: 'deck_1',
      title: 'TypeScript Basics',
      description: 'Core language concepts',
      created_at: '2026-12-20T00:00:00.000Z',
      updated_at: '2026-12-20T00:00:00.000Z',
    });

    assert.deepEqual(deck, {
      id: 'deck_1',
      title: 'TypeScript Basics',
      description: 'Core language concepts',
      cardCount: 0,
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: '2026-12-20T00:00:00.000Z',
    });
  });

  it('maps a flashcard row and converts null hint to undefined', () => {
    const card = mapFlashcardRowToDomain({
      id: 'card_1',
      deck_id: 'deck_1',
      question: 'What is strict mode?',
      answer: 'A TypeScript compiler mode enabling stronger checks.',
      difficulty: 'medium',
      hint: null,
      created_at: '2026-12-20T00:00:00.000Z',
      updated_at: '2026-12-20T00:00:00.000Z',
    });

    assert.deepEqual(card, {
      id: 'card_1',
      deckId: 'deck_1',
      question: 'What is strict mode?',
      answer: 'A TypeScript compiler mode enabling stronger checks.',
      difficulty: 'medium',
      hint: undefined,
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: '2026-12-20T00:00:00.000Z',
    });
  });

  it('throws on invalid difficulty values in persisted rows', () => {
    assert.throws(
      () =>
        mapFlashcardRowToDomain({
          id: 'card_bad',
          deck_id: 'deck_1',
          question: 'Q',
          answer: 'A',
          difficulty: 'invalid',
          hint: null,
          created_at: '2026-12-20T00:00:00.000Z',
          updated_at: '2026-12-20T00:00:00.000Z',
        }),
      /Invalid flashcard difficulty/
    );
  });
});
