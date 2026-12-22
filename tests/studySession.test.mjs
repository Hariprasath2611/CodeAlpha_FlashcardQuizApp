import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { closeDatabase } from '@/database';
import {
  getFlashcardPersistenceServices,
  resetFlashcardPersistenceServices,
} from '@/features/flashcards/services/persistence';
import {
  completeStudySession,
  createStudySession,
  getCurrentStudyCard,
  getStudyProgress,
  goToNextStudyCard,
  goToPreviousStudyCard,
  hideStudyAnswer,
  restartStudySession,
  showStudyAnswer,
  syncStudySessionCards,
  toggleStudyCardSide,
} from '@/features/flashcards/services/studySession';

import { createNodeSqliteClient } from './helpers/nodeSqliteClient.mjs';

const SAMPLE_CARDS = [
  {
    id: 'card_1',
    deckId: 'deck_1',
    question: 'What is JSX?',
    answer: 'A syntax extension for JavaScript describing UI elements.',
    difficulty: 'easy',
    hint: 'Used inside React components',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'card_2',
    deckId: 'deck_1',
    question: 'What does useEffect do?',
    answer: 'Runs side effects after React commits updates to the UI.',
    difficulty: 'medium',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'card_3',
    deckId: 'deck_1',
    question: 'What is a foreign key in SQLite?',
    answer: 'A constraint enforcing referential integrity between tables.',
    difficulty: 'hard',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
];

afterEach(async () => {
  resetFlashcardPersistenceServices();
  await closeDatabase();
});

describe('studySession state machine', () => {
  it('starts on the first card displaying the question side', () => {
    const state = createStudySession('deck_1', 'React Basics', SAMPLE_CARDS);
    const current = getCurrentStudyCard(state);
    const progress = getStudyProgress(state);

    assert.equal(state.currentIndex, 0);
    assert.equal(state.side, 'question');
    assert.equal(state.isComplete, false);
    assert.equal(current?.id, 'card_1');
    assert.deepEqual(progress, {
      currentPosition: 1,
      totalCards: 3,
      percentage: 33,
      isEmpty: false,
      isFirstCard: true,
      isLastCard: false,
      canGoPrevious: false,
      canGoNext: true,
    });
  });

  it('supports Show Answer, Hide Answer, and Toggle interactions', () => {
    let state = createStudySession('deck_1', 'React Basics', SAMPLE_CARDS);

    state = showStudyAnswer(state);
    assert.equal(state.side, 'answer');
    assert.equal(showStudyAnswer(state), state);

    state = hideStudyAnswer(state);
    assert.equal(state.side, 'question');
    assert.equal(hideStudyAnswer(state), state);

    state = toggleStudyCardSide(state);
    assert.equal(state.side, 'answer');

    state = toggleStudyCardSide(state);
    assert.equal(state.side, 'question');
  });

  it('navigates next and previous while resetting side to question', () => {
    let state = createStudySession('deck_1', 'React Basics', SAMPLE_CARDS);
    state = showStudyAnswer(state);
    assert.equal(state.side, 'answer');

    state = goToNextStudyCard(state);
    assert.equal(state.currentIndex, 1);
    assert.equal(state.side, 'question');
    assert.equal(getCurrentStudyCard(state)?.id, 'card_2');
    assert.equal(getStudyProgress(state).percentage, 67);

    state = showStudyAnswer(state);
    state = goToPreviousStudyCard(state);
    assert.equal(state.currentIndex, 0);
    assert.equal(state.side, 'question');
    assert.equal(getCurrentStudyCard(state)?.id, 'card_1');
  });

  it('clamps navigation strictly at first-card and last-card boundaries', () => {
    let state = createStudySession('deck_1', 'React Basics', SAMPLE_CARDS);

    // Cannot navigate before index 0.
    const beforeStart = goToPreviousStudyCard(state);
    assert.equal(beforeStart.currentIndex, 0);
    assert.equal(beforeStart, state);

    state = goToNextStudyCard(state);
    state = goToNextStudyCard(state);
    assert.equal(state.currentIndex, 2);
    assert.deepEqual(getStudyProgress(state), {
      currentPosition: 3,
      totalCards: 3,
      percentage: 100,
      isEmpty: false,
      isFirstCard: false,
      isLastCard: true,
      canGoPrevious: true,
      canGoNext: false,
    });

    // Cannot navigate beyond last index.
    const afterEnd = goToNextStudyCard(state);
    assert.equal(afterEnd.currentIndex, 2);
    assert.equal(afterEnd, state);
  });

  it('handles single-card deck progress cleanly', () => {
    const state = createStudySession('deck_1', 'Single Card', [SAMPLE_CARDS[0]]);
    assert.deepEqual(getStudyProgress(state), {
      currentPosition: 1,
      totalCards: 1,
      percentage: 100,
      isEmpty: false,
      isFirstCard: true,
      isLastCard: true,
      canGoPrevious: false,
      canGoNext: false,
    });
  });

  it('handles empty decks safely', () => {
    const state = createStudySession('deck_empty', 'Empty Deck', []);

    assert.equal(getCurrentStudyCard(state), null);
    assert.deepEqual(getStudyProgress(state), {
      currentPosition: 0,
      totalCards: 0,
      percentage: 0,
      isEmpty: true,
      isFirstCard: true,
      isLastCard: true,
      canGoPrevious: false,
      canGoNext: false,
    });

    assert.equal(showStudyAnswer(state), state);
    assert.equal(hideStudyAnswer(state), state);
    assert.equal(toggleStudyCardSide(state), state);
    assert.equal(goToNextStudyCard(state), state);
    assert.equal(goToPreviousStudyCard(state), state);
    assert.equal(completeStudySession(state), state);
  });

  it('transitions to completion state and restarts cleanly', () => {
    let state = createStudySession('deck_1', 'React Basics', SAMPLE_CARDS);
    state = goToNextStudyCard(state);
    state = showStudyAnswer(state);

    state = completeStudySession(state);
    assert.equal(state.isComplete, true);
    assert.equal(state.side, 'question');
    assert.equal(getCurrentStudyCard(state), null);
    assert.equal(getStudyProgress(state).percentage, 100);
    assert.equal(getStudyProgress(state).canGoNext, false);
    assert.equal(getStudyProgress(state).canGoPrevious, false);

    state = restartStudySession(state);
    assert.equal(state.isComplete, false);
    assert.equal(state.currentIndex, 0);
    assert.equal(state.side, 'question');
    assert.equal(getCurrentStudyCard(state)?.id, 'card_1');
  });

  it('reconciles deleted, reordered, and cleared cards safely', () => {
    let state = createStudySession('deck_1', 'React Basics', SAMPLE_CARDS);
    state = goToNextStudyCard(state); // card_2
    state = showStudyAnswer(state);

    // Reorder keeping current card_2 present.
    const reordered = [SAMPLE_CARDS[2], SAMPLE_CARDS[1], SAMPLE_CARDS[0]];
    const syncedKeep = syncStudySessionCards(state, 'Updated Deck', reordered);
    assert.equal(syncedKeep.deckTitle, 'Updated Deck');
    assert.equal(getCurrentStudyCard(syncedKeep)?.id, 'card_2');
    assert.equal(syncedKeep.currentIndex, 1);
    assert.equal(syncedKeep.side, 'answer');

    // Delete current card_2: clamps index and resets side to question.
    const withoutCurrent = [SAMPLE_CARDS[0], SAMPLE_CARDS[2]];
    const syncedAfterDelete = syncStudySessionCards(syncedKeep, 'Updated Deck', withoutCurrent);
    assert.equal(syncedAfterDelete.currentIndex, 1);
    assert.equal(getCurrentStudyCard(syncedAfterDelete)?.id, 'card_3');
    assert.equal(syncedAfterDelete.side, 'question');

    // Delete all cards: safely falls back to empty state.
    const syncedEmpty = syncStudySessionCards(syncedAfterDelete, 'Updated Deck', []);
    assert.equal(syncedEmpty.cards.length, 0);
    assert.equal(syncedEmpty.currentIndex, 0);
    assert.equal(syncedEmpty.isComplete, false);
    assert.equal(getCurrentStudyCard(syncedEmpty), null);
  });

  it('loads real SQLite deck cards into a study session and handles deletion cleanly', async () => {
    const services = await getFlashcardPersistenceServices(async () =>
      createNodeSqliteClient(':memory:')
    );

    const deck = await services.deckService.createDeck({
      title: 'SQLite Study Deck',
      description: 'Integration check',
    });

    const cardA = await services.flashcardService.createCard({
      deckId: deck.id,
      question: 'Question A',
      answer: 'Answer A',
      difficulty: 'easy',
    });
    const cardB = await services.flashcardService.createCard({
      deckId: deck.id,
      question: 'Question B',
      answer: 'Answer B',
      difficulty: 'hard',
    });

    const loadedCards = await services.flashcardService.getCardsByDeckId(deck.id);
    let session = createStudySession(deck.id, deck.title, loadedCards);
    assert.equal(session.cards.length, 2);

    // Move to second card and show its answer.
    session = goToNextStudyCard(session);
    session = showStudyAnswer(session);
    const activeCard = getCurrentStudyCard(session);
    assert.ok(activeCard);

    // Delete the active card from SQLite and reconcile session state.
    await services.flashcardService.deleteCard(activeCard.id);
    const refreshedCards = await services.flashcardService.getCardsByDeckId(deck.id);
    session = syncStudySessionCards(session, deck.title, refreshedCards);

    assert.equal(session.cards.length, 1);
    assert.equal(session.currentIndex, 0);
    assert.equal(session.side, 'question');
    const remainingId = activeCard.id === cardA.id ? cardB.id : cardA.id;
    assert.equal(getCurrentStudyCard(session)?.id, remainingId);
  });
});
