import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DatabaseNotConfiguredError } from '@/database';
import {
  FlashcardValidationError,
  createFlashcardService,
  validateCreateFlashcardInput,
  validateUpdateFlashcardInput,
} from '@/features/flashcards/services/flashcardService';

function createMockRepository() {
  const calls = [];
  const sampleCard = {
    id: 'card_1',
    deckId: 'deck_1',
    question: 'Sample question',
    answer: 'Sample answer',
    difficulty: 'medium',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
  };

  return {
    calls,
    async getDecks() {
      calls.push({ method: 'getDecks' });
      return [];
    },
    async getCardsByDeckId(deckId) {
      calls.push({ method: 'getCardsByDeckId', deckId });
      return [sampleCard];
    },
    async getCardById(cardId) {
      calls.push({ method: 'getCardById', cardId });
      return sampleCard;
    },
    async createCard(input) {
      calls.push({ method: 'createCard', input });
      return { ...sampleCard, ...input };
    },
    async updateCard(cardId, input) {
      calls.push({ method: 'updateCard', cardId, input });
      return { ...sampleCard, id: cardId, ...input };
    },
    async deleteCard(cardId) {
      calls.push({ method: 'deleteCard', cardId });
    },
    async deleteCardsByDeckId(deckId) {
      calls.push({ method: 'deleteCardsByDeckId', deckId });
      return 1;
    },
  };
}

describe('flashcardService', () => {
  it('returns Day 1 module info without requiring a connected database', () => {
    const service = createFlashcardService();
    const info = service.getModuleInfo();

    assert.equal(info.title, 'Flashcards Module');
    assert.equal(info.databaseName, 'flashcard_quiz.db');
    assert.equal(info.schemaVersion, 1);
  });

  it('throws DatabaseNotConfiguredError when no repository is provided', () => {
    const service = createFlashcardService();

    assert.throws(() => service.getDecks(), DatabaseNotConfiguredError);
  });

  it('validates and trims create input before delegating to repository', async () => {
    const repo = createMockRepository();
    const service = createFlashcardService(repo);

    await service.createCard({
      deckId: '  deck_1  ',
      question: '  What is Expo Router?  ',
      answer: '  File-based routing for React Native.  ',
      hint: '   ',
    });

    assert.deepEqual(repo.calls[0], {
      method: 'createCard',
      input: {
        deckId: 'deck_1',
        question: 'What is Expo Router?',
        answer: 'File-based routing for React Native.',
        hint: undefined,
      },
    });
  });

  it('rejects blank fields on create and update validation', () => {
    assert.throws(
      () =>
        validateCreateFlashcardInput({
          deckId: ' ',
          question: '',
          answer: '   ',
        }),
      (error) => {
        assert.ok(error instanceof FlashcardValidationError);
        assert.equal(error.issues.length, 3);
        return true;
      }
    );

    assert.throws(
      () => validateUpdateFlashcardInput(' ', { question: '   ' }),
      (error) => {
        assert.ok(error instanceof FlashcardValidationError);
        assert.equal(error.issues.length, 2);
        return true;
      }
    );
  });

  it('rejects blank deckId and cardId lookups/deletes', () => {
    const service = createFlashcardService(createMockRepository());

    assert.throws(() => service.getCardsByDeckId('  '), FlashcardValidationError);
    assert.throws(() => service.deleteCard(''), FlashcardValidationError);
  });
});
