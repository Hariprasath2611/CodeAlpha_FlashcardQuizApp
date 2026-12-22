import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import {
  closeDatabase,
  createSqliteDeckRepository,
  initializeDatabase,
} from '@/database';
import { formatCardCount } from '@/features/flashcards/services/formatting';
import {
  getFlashcardPersistenceServices,
  resetFlashcardPersistenceServices,
} from '@/features/flashcards/services/persistence';
import {
  evaluateQuizReadiness,
  filterValidQuizCards,
  generateQuizQuestions,
  getDifficultyCounts,
} from '@/features/flashcards/services/quizQuestionGenerator';
import {
  calculateQuizScore,
  createQuizSession,
  getCurrentQuizQuestion,
  goToNextQuizQuestion,
  restartQuizSession,
  selectQuizOption,
  submitQuizAnswer,
} from '@/features/flashcards/services/quizSession';
import {
  completeStudySession,
  createStudySession,
  getCurrentStudyCard,
  goToNextStudyCard,
  showStudyAnswer,
  syncStudySessionCards,
} from '@/features/flashcards/services/studySession';

import {
  createNodeSqliteClient,
  createTempDbFixture,
} from './helpers/nodeSqliteClient.mjs';

const identityShuffle = (items) => [...items];

afterEach(async () => {
  resetFlashcardPersistenceServices();
  await closeDatabase();
});

describe('Day 5 QA regression tests', () => {
  it('formats card count labels consistently', () => {
    assert.equal(formatCardCount(0), '0 cards');
    assert.equal(formatCardCount(1), '1 card');
    assert.equal(formatCardCount(4), '4 cards');
  });

  it('serializes concurrent SQLite transactions and isolates rollbacks', async () => {
    const client = await initializeDatabase(async () => createNodeSqliteClient(':memory:'));
    const deckRepo = createSqliteDeckRepository(client);

    // Parallel writes must serialize cleanly without overlapping BEGIN errors.
    const [deckA, deckB] = await Promise.all([
      deckRepo.createDeck({ title: 'Concurrent A' }),
      deckRepo.createDeck({ title: 'Concurrent B' }),
    ]);

    assert.equal(deckA.title, 'Concurrent A');
    assert.equal(deckB.title, 'Concurrent B');

    // A failing transaction rolls back cleanly without poisoning the next write.
    await assert.rejects(
      () =>
        client.withTransaction(async () => {
          await client.run(
            `INSERT INTO decks (id, title, description, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?);`,
            [
              'rollback_deck',
              'Should Rollback',
              '',
              '2026-12-22T00:00:00.000Z',
              '2026-12-22T00:00:00.000Z',
            ]
          );
          throw new Error('Forced failure');
        }),
      /Forced failure/
    );

    const afterRollback = await deckRepo.createDeck({ title: 'After Failure' });
    assert.equal(afterRollback.title, 'After Failure');

    const allDecks = await deckRepo.getAllDecks();
    assert.equal(allDecks.length, 3);
    assert.equal(
      allDecks.some((deck) => deck.title === 'Should Rollback'),
      false
    );
  });

  it('filters malformed blank-question or blank-answer cards out of quiz mode', () => {
    const mixedCards = [
      {
        id: 'ok1',
        deckId: 'd1',
        question: 'Valid Q1',
        answer: 'Answer 1',
        difficulty: 'easy',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
      {
        id: 'bad_q',
        deckId: 'd1',
        question: '   ',
        answer: 'Orphan Answer',
        difficulty: 'easy',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
      {
        id: 'bad_a',
        deckId: 'd1',
        question: 'No Answer Question',
        answer: '',
        difficulty: 'medium',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
      {
        id: 'ok2',
        deckId: 'd1',
        question: 'Valid Q2',
        answer: 'Answer 2',
        difficulty: 'hard',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
    ];

    assert.equal(filterValidQuizCards(mixedCards).length, 2);
    assert.deepEqual(getDifficultyCounts(mixedCards), {
      all: 2,
      easy: 1,
      medium: 0,
      hard: 1,
    });

    const readiness = evaluateQuizReadiness(mixedCards, 'all');
    assert.equal(readiness.canStart, true);
    assert.equal(readiness.questionCount, 2);
    assert.equal(readiness.optionCount, 2);

    const questions = generateQuizQuestions(mixedCards, 'all', {
      shuffle: identityShuffle,
    });
    assert.deepEqual(
      questions.map((q) => q.cardId),
      ['ok1', 'ok2']
    );
  });

  it('guards repeated rapid quiz submissions and restarts cleanly', () => {
    const cards = [
      {
        id: 'c1',
        deckId: 'd1',
        question: 'Q1',
        answer: 'A1',
        difficulty: 'easy',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
      {
        id: 'c2',
        deckId: 'd1',
        question: 'Q2',
        answer: 'A2',
        difficulty: 'medium',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
    ];

    const questions = generateQuizQuestions(cards, 'all', { shuffle: identityShuffle });
    let state = createQuizSession('d1', 'Deck', questions, 'all');

    const q1 = getCurrentQuizQuestion(state);
    state = selectQuizOption(state, q1.options.find((o) => o.isCorrect).id);
    state = submitQuizAnswer(state);
    state = submitQuizAnswer(state);
    state = submitQuizAnswer(state);

    assert.equal(calculateQuizScore(state).correctCount, 1);
    assert.equal(calculateQuizScore(state).answeredCount, 1);

    state = goToNextQuizQuestion(state);
    const q2 = getCurrentQuizQuestion(state);
    state = selectQuizOption(state, q2.options.find((o) => !o.isCorrect).id);
    state = submitQuizAnswer(state);
    state = goToNextQuizQuestion(state);
    state = goToNextQuizQuestion(state);

    assert.equal(state.isComplete, true);
    assert.deepEqual(calculateQuizScore(state), {
      totalQuestions: 2,
      answeredCount: 2,
      correctCount: 1,
      incorrectCount: 1,
      score: 1,
      percentage: 50,
    });

    const reversedQuestions = generateQuizQuestions(cards, 'all', {
      shuffle: (items) => [...items].reverse(),
    });
    const restarted = restartQuizSession(state, reversedQuestions);
    assert.equal(restarted.isComplete, false);
    assert.equal(restarted.currentIndex, 0);
    assert.equal(calculateQuizScore(restarted).answeredCount, 0);
    assert.equal(getCurrentQuizQuestion(restarted)?.cardId, 'c2');
  });

  it('keeps study session safe when cards are deleted before current card or cleared on completion', () => {
    const cards = [
      {
        id: 'c1',
        deckId: 'd1',
        question: 'Q1',
        answer: 'A1',
        difficulty: 'easy',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
      {
        id: 'c2',
        deckId: 'd1',
        question: 'Q2',
        answer: 'A2',
        difficulty: 'medium',
        createdAt: '2026-12-22T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
    ];

    let state = createStudySession('d1', 'Deck', cards);
    state = goToNextStudyCard(state);
    state = showStudyAnswer(state);
    assert.equal(getCurrentStudyCard(state)?.id, 'c2');

    // Removing card before c2 keeps user on c2 with answer side preserved.
    state = syncStudySessionCards(state, 'Deck', [cards[1]]);
    assert.equal(state.currentIndex, 0);
    assert.equal(getCurrentStudyCard(state)?.id, 'c2');
    assert.equal(state.side, 'answer');

    // Completing and then clearing the deck safely returns to empty state.
    state = completeStudySession(state);
    assert.equal(state.isComplete, true);
    state = syncStudySessionCards(state, 'Deck', []);
    assert.equal(state.isComplete, false);
    assert.equal(state.cards.length, 0);
    assert.equal(getCurrentStudyCard(state), null);
  });

  it('runs end-to-end CRUD, persistence reopen, Study Mode, and Quiz Mode flow', async () => {
    const fixture = createTempDbFixture();

    try {
      const opener = async () => createNodeSqliteClient(fixture.filePath);
      const services = await getFlashcardPersistenceServices(opener);

      // Day 2 CRUD
      const deck = await services.deckService.createDeck({
        title: 'Release QA Deck',
        description: 'End-to-end validation',
      });
      const c1 = await services.flashcardService.createCard({
        deckId: deck.id,
        question: 'What enforces FK cascades in SQLite?',
        answer: 'PRAGMA foreign_keys = ON',
        difficulty: 'hard',
      });
      await services.flashcardService.createCard({
        deckId: deck.id,
        question: 'Which command typechecks TypeScript?',
        answer: 'npm run typecheck',
        difficulty: 'easy',
      });
      await services.flashcardService.createCard({
        deckId: deck.id,
        question: 'Which hook keeps deck list fresh on return?',
        answer: 'useFocusEffect',
        difficulty: 'medium',
      });

      await services.flashcardService.updateCard(c1.id, {
        hint: 'Enabled per database connection',
      });

      // Reopen database to verify persistence
      resetFlashcardPersistenceServices();
      await closeDatabase();

      const reopened = await getFlashcardPersistenceServices(opener);
      const cards = await reopened.flashcardService.getCardsByDeckId(deck.id);
      assert.equal(cards.length, 3);

      // Day 3 Study Mode
      let study = createStudySession(deck.id, deck.title, cards);
      study = showStudyAnswer(study);
      study = goToNextStudyCard(study);
      assert.equal(study.side, 'question');
      study = goToNextStudyCard(study);
      study = completeStudySession(study);
      assert.equal(study.isComplete, true);

      // Day 4 Quiz Mode (all cards + filtered)
      const quizQuestions = generateQuizQuestions(cards, 'all', {
        shuffle: identityShuffle,
      });
      let quiz = createQuizSession(deck.id, deck.title, quizQuestions, 'all');
      for (let i = 0; i < quizQuestions.length; i += 1) {
        const current = getCurrentQuizQuestion(quiz);
        assert.equal(current.options.length, 3);
        quiz = selectQuizOption(quiz, current.options.find((o) => o.isCorrect).id);
        quiz = submitQuizAnswer(quiz);
        quiz = goToNextQuizQuestion(quiz);
      }
      assert.equal(quiz.isComplete, true);
      assert.equal(calculateQuizScore(quiz).percentage, 100);

      // Cascade delete cleans up deck and flashcards
      await reopened.deckService.deleteDeck(deck.id);
      assert.equal((await reopened.deckService.getAllDecks()).length, 0);
      assert.equal((await reopened.flashcardService.getCardsByDeckId(deck.id)).length, 0);
    } finally {
      resetFlashcardPersistenceServices();
      await closeDatabase();
      fixture.cleanup();
    }
  });
});
