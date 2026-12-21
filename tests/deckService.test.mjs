import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DatabaseNotConfiguredError } from '@/database';
import {
  DeckValidationError,
  createDeckService,
  validateCreateDeckInput,
  validateUpdateDeckInput,
} from '@/features/flashcards/services/deckService';

function createMockDeckRepository() {
  const calls = [];
  const sampleDeck = {
    id: 'deck_1',
    title: 'Sample',
    description: 'Description',
    cardCount: 0,
    createdAt: '2026-12-21T00:00:00.000Z',
    updatedAt: '2026-12-21T00:00:00.000Z',
  };

  return {
    calls,
    async getAllDecks() {
      calls.push({ method: 'getAllDecks' });
      return [sampleDeck];
    },
    async getDeckById(deckId) {
      calls.push({ method: 'getDeckById', deckId });
      return sampleDeck;
    },
    async createDeck(input) {
      calls.push({ method: 'createDeck', input });
      return { ...sampleDeck, ...input };
    },
    async updateDeck(deckId, input) {
      calls.push({ method: 'updateDeck', deckId, input });
      return { ...sampleDeck, id: deckId, ...input };
    },
    async deleteDeck(deckId) {
      calls.push({ method: 'deleteDeck', deckId });
    },
  };
}

describe('deckService', () => {
  it('throws DatabaseNotConfiguredError when no repository is provided', () => {
    const service = createDeckService();
    assert.throws(() => service.getAllDecks(), DatabaseNotConfiguredError);
  });

  it('validates and trims deck input before delegating', async () => {
    const repo = createMockDeckRepository();
    const service = createDeckService(repo);

    await service.createDeck({
      title: '  JavaScript  ',
      description: '  Closures and async  ',
    });

    assert.deepEqual(repo.calls[0], {
      method: 'createDeck',
      input: {
        title: 'JavaScript',
        description: 'Closures and async',
      },
    });
  });

  it('rejects blank and overly long titles or descriptions', () => {
    assert.throws(
      () => validateCreateDeckInput({ title: '   ' }),
      DeckValidationError
    );
    assert.throws(
      () => validateCreateDeckInput({ title: 'a'.repeat(81) }),
      DeckValidationError
    );
    assert.throws(
      () =>
        validateCreateDeckInput({
          title: 'Valid',
          description: 'd'.repeat(301),
        }),
      DeckValidationError
    );
    assert.throws(
      () => validateUpdateDeckInput(' ', { title: '   ' }),
      (error) => {
        assert.ok(error instanceof DeckValidationError);
        assert.equal(error.issues.length, 2);
        return true;
      }
    );
  });

  it('rejects blank deckId for lookup and delete', () => {
    const service = createDeckService(createMockDeckRepository());
    assert.throws(() => service.getDeckById(' '), DeckValidationError);
    assert.throws(() => service.deleteDeck(''), DeckValidationError);
  });
});
