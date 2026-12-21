import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import {
  DatabaseInitializationError,
  DuplicateEntityError,
  EntityNotFoundError,
  closeDatabase,
  createSqliteDeckRepository,
  createSqliteFlashcardRepository,
  getCurrentSchemaVersion,
  getDatabaseStatus,
  initializeDatabase,
} from '@/database';
import { DeckValidationError } from '@/features/flashcards/services/deckService';
import { toUserErrorMessage } from '@/features/flashcards/services/errorMessages';
import { FlashcardValidationError } from '@/features/flashcards/services/flashcardService';
import {
  getFlashcardPersistenceServices,
  resetFlashcardPersistenceServices,
} from '@/features/flashcards/services/persistence';

import {
  createNodeSqliteClient,
  createTempDbFixture,
} from './helpers/nodeSqliteClient.mjs';

afterEach(async () => {
  resetFlashcardPersistenceServices();
  await closeDatabase();
});

describe('SQLite database initialization and migrations', () => {
  it('initializes schema, sets PRAGMA user_version, and enables foreign keys', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));

    const status = getDatabaseStatus();
    assert.equal(status.initialized, true);
    assert.equal(status.engine, 'sqlite');
    assert.equal(status.schemaVersion, 1);
    assert.equal(status.error, undefined);

    assert.equal(await getCurrentSchemaVersion(client), 1);

    const fkRow = await client.queryOne('PRAGMA foreign_keys;');
    assert.equal(fkRow?.foreign_keys, 1);
  });

  it('deduplicates concurrent initialization calls', async () => {
    let openCount = 0;
    const opener = async () => {
      openCount += 1;
      return createNodeSqliteClient(':memory:');
    };

    const [first, second] = await Promise.all([
      initializeDatabase(opener),
      initializeDatabase(opener),
    ]);

    assert.equal(first, second);
    assert.equal(openCount, 1);
  });

  it('handles initialization failure and allows a clean retry', async () => {
    let shouldFail = true;
    const opener = async () => {
      if (shouldFail) {
        throw new Error('Disk full');
      }
      return createNodeSqliteClient(':memory:');
    };

    await assert.rejects(
      () => initializeDatabase(opener),
      (error) => {
        assert.ok(error instanceof DatabaseInitializationError);
        assert.match(error.message, /Disk full/);
        return true;
      }
    );

    const failedStatus = getDatabaseStatus();
    assert.equal(failedStatus.initialized, false);
    assert.match(failedStatus.error ?? '', /Disk full/);

    shouldFail = false;
    await initializeDatabase(opener);
    assert.equal(getDatabaseStatus().initialized, true);
    assert.equal(getDatabaseStatus().error, undefined);
  });
});

describe('SQLite deck repository', () => {
  it('creates, retrieves, updates, and deletes decks with accurate card counts', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));
    const deckRepo = createSqliteDeckRepository(client);
    const cardRepo = createSqliteFlashcardRepository(client, deckRepo);

    const created = await deckRepo.createDeck({
      title: '  React Native  ',
      description: '  Core mobile concepts  ',
    });

    assert.equal(created.title, 'React Native');
    assert.equal(created.description, 'Core mobile concepts');
    assert.equal(created.cardCount, 0);

    await cardRepo.createCard({
      deckId: created.id,
      question: 'What is Metro?',
      answer: 'The JavaScript bundler for React Native.',
      difficulty: 'easy',
    });

    const loadedById = await deckRepo.getDeckById(created.id);
    assert.equal(loadedById?.cardCount, 1);

    const allDecks = await deckRepo.getAllDecks();
    assert.equal(allDecks.length, 1);
    assert.equal(allDecks[0].cardCount, 1);

    const updated = await deckRepo.updateDeck(created.id, {
      title: 'react native',
      description: 'Updated description',
    });
    assert.equal(updated.title, 'react native');
    assert.equal(updated.description, 'Updated description');
    assert.equal(updated.cardCount, 1);

    await deckRepo.deleteDeck(created.id);
    assert.equal(await deckRepo.getDeckById(created.id), null);
    assert.deepEqual(await cardRepo.getCardsByDeckId(created.id), []);
  });

  it('rejects duplicate deck titles and handles missing/blank IDs', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));
    const deckRepo = createSqliteDeckRepository(client);

    const deckA = await deckRepo.createDeck({ title: 'TypeScript' });
    const deckB = await deckRepo.createDeck({ title: 'SQLite' });

    await assert.rejects(
      () => deckRepo.createDeck({ title: 'typescript' }),
      DuplicateEntityError
    );

    await assert.rejects(
      () => deckRepo.updateDeck(deckB.id, { title: 'TYPESCRIPT' }),
      DuplicateEntityError
    );

    assert.equal(await deckRepo.getDeckById('   '), null);
    assert.equal(await deckRepo.getDeckById('missing_id'), null);

    await assert.rejects(
      () => deckRepo.updateDeck('missing_id', { title: 'Other' }),
      EntityNotFoundError
    );
    await assert.rejects(() => deckRepo.deleteDeck('missing_id'), EntityNotFoundError);

    assert.equal((await deckRepo.getDeckById(deckA.id))?.title, 'TypeScript');
  });
});

describe('SQLite flashcard repository', () => {
  it('performs full flashcard CRUD and preserves/clears optional hint correctly', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));
    const deckRepo = createSqliteDeckRepository(client);
    const cardRepo = createSqliteFlashcardRepository(client, deckRepo);

    const deck = await deckRepo.createDeck({ title: 'Algorithms' });

    const card = await cardRepo.createCard({
      deckId: deck.id,
      question: 'What is binary search?',
      answer: 'Divide and conquer on sorted data.',
      hint: 'Halves search space each step',
    });

    assert.equal(card.difficulty, 'medium');
    assert.equal(card.hint, 'Halves search space each step');

    const loaded = await cardRepo.getCardById(card.id);
    assert.deepEqual(loaded, card);

    const updatedKeepHint = await cardRepo.updateCard(card.id, {
      difficulty: 'hard',
      question: 'Time complexity of binary search?',
    });
    assert.equal(updatedKeepHint.difficulty, 'hard');
    assert.equal(updatedKeepHint.hint, 'Halves search space each step');

    const updatedClearHint = await cardRepo.updateCard(card.id, {
      hint: '   ',
    });
    assert.equal(updatedClearHint.hint, undefined);

    await cardRepo.deleteCard(card.id);
    assert.equal(await cardRepo.getCardById(card.id), null);
    assert.equal((await deckRepo.getDeckById(deck.id))?.cardCount, 0);
  });

  it('deletes all flashcards in a single deck without affecting other decks', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));
    const deckRepo = createSqliteDeckRepository(client);
    const cardRepo = createSqliteFlashcardRepository(client, deckRepo);

    const deckA = await deckRepo.createDeck({ title: 'Deck A' });
    const deckB = await deckRepo.createDeck({ title: 'Deck B' });

    await cardRepo.createCard({ deckId: deckA.id, question: 'Q1', answer: 'A1' });
    await cardRepo.createCard({ deckId: deckA.id, question: 'Q2', answer: 'A2' });
    await cardRepo.createCard({ deckId: deckB.id, question: 'QB', answer: 'AB' });

    const removedCount = await cardRepo.deleteCardsByDeckId(deckA.id);
    assert.equal(removedCount, 2);
    assert.equal((await deckRepo.getDeckById(deckA.id))?.cardCount, 0);
    assert.equal((await deckRepo.getDeckById(deckB.id))?.cardCount, 1);

    await assert.rejects(
      () => cardRepo.deleteCardsByDeckId('missing_deck'),
      EntityNotFoundError
    );
  });

  it('enforces foreign-key integrity and rejects invalid deck/card references', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));
    const deckRepo = createSqliteDeckRepository(client);
    const cardRepo = createSqliteFlashcardRepository(client, deckRepo);

    await assert.rejects(
      () =>
        cardRepo.createCard({
          deckId: 'non_existent_deck',
          question: 'Orphan Q',
          answer: 'Orphan A',
        }),
      EntityNotFoundError
    );

    // Verify SQLite itself enforces FOREIGN KEY constraint on raw insert.
    await assert.rejects(
      () =>
        client.run(
          `INSERT INTO flashcards (id, deck_id, question, answer, difficulty, hint, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            'orphan_1',
            'non_existent_deck',
            'Q',
            'A',
            'easy',
            null,
            '2026-12-21T00:00:00.000Z',
            '2026-12-21T00:00:00.000Z',
          ]
        ),
      /FOREIGN KEY constraint failed/
    );

    assert.equal(await cardRepo.getCardById('missing_card'), null);
    assert.deepEqual(await cardRepo.getCardsByDeckId('   '), []);
    await assert.rejects(
      () => cardRepo.updateCard('missing_card', { answer: 'New' }),
      EntityNotFoundError
    );
    await assert.rejects(() => cardRepo.deleteCard('missing_card'), EntityNotFoundError);
  });
});

describe('SQLite persistence across database close and reopen', () => {
  it('retains decks and flashcards after closing and reopening the database file', async () => {
    const fixture = createTempDbFixture();

    try {
      const opener = async () => createNodeSqliteClient(fixture.filePath);

      const services1 = await getFlashcardPersistenceServices(opener);
      const deck = await services1.deckService.createDeck({
        title: 'Operating Systems',
        description: 'Processes, threads, and memory',
      });
      const card = await services1.flashcardService.createCard({
        deckId: deck.id,
        question: 'What is a deadlock?',
        answer: 'A state where processes wait indefinitely for resources held by each other.',
        difficulty: 'hard',
        hint: 'Think of the four Coffman conditions',
      });

      resetFlashcardPersistenceServices();
      await closeDatabase();

      // Reopen the exact same database file.
      const services2 = await getFlashcardPersistenceServices(opener);
      const reopenedDecks = await services2.deckService.getAllDecks();

      assert.equal(reopenedDecks.length, 1);
      assert.equal(reopenedDecks[0].id, deck.id);
      assert.equal(reopenedDecks[0].title, 'Operating Systems');
      assert.equal(reopenedDecks[0].cardCount, 1);

      const reopenedCards = await services2.flashcardService.getCardsByDeckId(deck.id);
      assert.equal(reopenedCards.length, 1);
      assert.equal(reopenedCards[0].id, card.id);
      assert.equal(reopenedCards[0].difficulty, 'hard');
      assert.equal(reopenedCards[0].hint, 'Think of the four Coffman conditions');
    } finally {
      resetFlashcardPersistenceServices();
      await closeDatabase();
      fixture.cleanup();
    }
  });

  it('formats validation and database errors into user-friendly messages', () => {
    assert.equal(
      toUserErrorMessage(new DeckValidationError([{ field: 'title', message: 'Title required.' }])),
      'Title required.'
    );
    assert.equal(
      toUserErrorMessage(
        new FlashcardValidationError([{ field: 'question', message: 'Question required.' }])
      ),
      'Question required.'
    );
    assert.match(
      toUserErrorMessage(new DuplicateEntityError('Deck', 'JS', 'A deck named "JS" already exists.')),
      /already exists/
    );
    assert.match(
      toUserErrorMessage(new EntityNotFoundError('Deck', 'deck_9')),
      /not found/
    );
  });
});
