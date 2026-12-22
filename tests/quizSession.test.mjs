import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { closeDatabase } from '@/database';
import {
  getFlashcardPersistenceServices,
  resetFlashcardPersistenceServices,
} from '@/features/flashcards/services/persistence';
import {
  QuizGenerationError,
  evaluateQuizReadiness,
  filterCardsByDifficulty,
  generateQuizQuestions,
  getDifficultyCounts,
  normalizeAnswerKey,
  normalizeQuizDifficultyFilter,
} from '@/features/flashcards/services/quizQuestionGenerator';
import {
  calculateQuizScore,
  createQuizSession,
  getCurrentQuizQuestion,
  getQuizProgress,
  getQuizSubmissionForCurrentQuestion,
  goToNextQuizQuestion,
  restartQuizSession,
  selectQuizOption,
  submitQuizAnswer,
} from '@/features/flashcards/services/quizSession';

import { createNodeSqliteClient } from './helpers/nodeSqliteClient.mjs';

const identityShuffle = (items) => [...items];

const SAMPLE_DECK_CARDS = [
  {
    id: 'c1',
    deckId: 'd1',
    question: 'Q1 Easy',
    answer: 'Alpha',
    difficulty: 'easy',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'c2',
    deckId: 'd1',
    question: 'Q2 Easy',
    answer: 'Beta',
    difficulty: 'easy',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'c3',
    deckId: 'd1',
    question: 'Q3 Medium',
    answer: 'Gamma',
    difficulty: 'medium',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'c4',
    deckId: 'd1',
    question: 'Q4 Hard',
    answer: 'Delta',
    difficulty: 'hard',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'c5',
    deckId: 'd1',
    question: 'Q5 Hard',
    answer: 'Epsilon',
    difficulty: 'hard',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
];

afterEach(async () => {
  resetFlashcardPersistenceServices();
  await closeDatabase();
});

describe('quizQuestionGenerator', () => {
  it('computes difficulty counts and filters cards accurately', () => {
    assert.deepEqual(getDifficultyCounts(SAMPLE_DECK_CARDS), {
      all: 5,
      easy: 2,
      medium: 1,
      hard: 2,
    });
    assert.equal(filterCardsByDifficulty(SAMPLE_DECK_CARDS, 'all').length, 5);
    assert.equal(filterCardsByDifficulty(SAMPLE_DECK_CARDS, 'easy').length, 2);
    assert.equal(filterCardsByDifficulty(SAMPLE_DECK_CARDS, 'medium').length, 1);
    assert.equal(filterCardsByDifficulty(SAMPLE_DECK_CARDS, 'hard').length, 2);
    assert.equal(normalizeQuizDifficultyFilter('hard'), 'hard');
    assert.equal(normalizeQuizDifficultyFilter('invalid'), 'all');
  });

  it('generates up to 4 unique real options and prioritizes same-difficulty distractors', () => {
    const questions = generateQuizQuestions(SAMPLE_DECK_CARDS, 'easy', {
      shuffle: identityShuffle,
    });

    assert.equal(questions.length, 2);
    const first = questions[0];
    assert.equal(first.cardId, 'c1');
    assert.equal(first.options.length, 4);

    // Same-difficulty distractor "Beta" must be included before other difficulties.
    const optionTexts = first.options.map((opt) => opt.text);
    assert.deepEqual(optionTexts, ['Alpha', 'Beta', 'Gamma', 'Delta']);
    assert.equal(first.options.filter((opt) => opt.isCorrect).length, 1);

    const uniqueKeys = new Set(optionTexts.map(normalizeAnswerKey));
    assert.equal(uniqueKeys.size, 4);
  });

  it('never invents fake distractors when fewer than 4 unique answers exist', () => {
    const twoCards = SAMPLE_DECK_CARDS.slice(0, 2);
    const questions = generateQuizQuestions(twoCards, 'all', {
      shuffle: identityShuffle,
    });

    assert.equal(questions.length, 2);
    assert.equal(questions[0].options.length, 2);
    assert.deepEqual(
      questions[0].options.map((o) => o.text),
      ['Alpha', 'Beta']
    );
  });

  it('handles empty decks, empty filters, and insufficient unique answers safely', () => {
    const emptyReadiness = evaluateQuizReadiness([], 'all');
    assert.equal(emptyReadiness.canStart, false);
    assert.equal(emptyReadiness.reason, 'empty_deck');
    assert.throws(
      () => generateQuizQuestions([], 'all', { shuffle: identityShuffle }),
      QuizGenerationError
    );

    const noHardCards = SAMPLE_DECK_CARDS.slice(0, 2);
    const emptyFilterReadiness = evaluateQuizReadiness(noHardCards, 'hard');
    assert.equal(emptyFilterReadiness.canStart, false);
    assert.equal(emptyFilterReadiness.reason, 'empty_filter');

    const duplicateAnswers = [
      SAMPLE_DECK_CARDS[0],
      { ...SAMPLE_DECK_CARDS[1], answer: '  alpha  ' },
    ];
    const dupReadiness = evaluateQuizReadiness(duplicateAnswers, 'all');
    assert.equal(dupReadiness.canStart, false);
    assert.equal(dupReadiness.reason, 'insufficient_unique_answers');
    assert.equal(dupReadiness.uniqueAnswerCount, 1);
  });
});

describe('quizSession state machine and scoring', () => {
  it('initializes quiz session cleanly and blocks premature submit or navigation', () => {
    const questions = generateQuizQuestions(SAMPLE_DECK_CARDS.slice(0, 3), 'all', {
      shuffle: identityShuffle,
    });
    const state = createQuizSession('d1', 'Core Deck', questions, 'all');

    assert.equal(state.currentIndex, 0);
    assert.equal(state.selectedOptionId, null);
    assert.equal(state.isComplete, false);
    assert.equal(getCurrentQuizQuestion(state)?.cardId, 'c1');

    // Cannot submit without selection or advance before submission.
    assert.equal(submitQuizAnswer(state), state);
    assert.equal(goToNextQuizQuestion(state), state);

    assert.deepEqual(calculateQuizScore(state), {
      totalQuestions: 3,
      answeredCount: 0,
      correctCount: 0,
      incorrectCount: 0,
      score: 0,
      percentage: 0,
    });
  });

  it('supports single option selection, feedback, and prevents duplicate submission/scoring', () => {
    const questions = generateQuizQuestions(SAMPLE_DECK_CARDS.slice(0, 3), 'all', {
      shuffle: identityShuffle,
    });
    let state = createQuizSession('d1', 'Core Deck', questions, 'all');
    const q1 = getCurrentQuizQuestion(state);
    const correctOpt = q1.options.find((opt) => opt.isCorrect);
    const wrongOpt = q1.options.find((opt) => !opt.isCorrect);

    // Ignore unknown option IDs.
    assert.equal(selectQuizOption(state, 'unknown_opt'), state);

    // Can change selection before submitting.
    state = selectQuizOption(state, wrongOpt.id);
    assert.equal(state.selectedOptionId, wrongOpt.id);
    state = selectQuizOption(state, correctOpt.id);
    assert.equal(state.selectedOptionId, correctOpt.id);

    // Submit correct answer.
    state = submitQuizAnswer(state);
    const submission = getQuizSubmissionForCurrentQuestion(state);
    assert.equal(submission?.isCorrect, true);
    assert.equal(submission?.correctAnswer, 'Alpha');

    // Duplicate submission and changing selection after submit are blocked.
    assert.equal(selectQuizOption(state, wrongOpt.id), state);
    assert.equal(submitQuizAnswer(state), state);

    assert.deepEqual(calculateQuizScore(state), {
      totalQuestions: 3,
      answeredCount: 1,
      correctCount: 1,
      incorrectCount: 0,
      score: 1,
      percentage: 33,
    });
  });

  it('completes quiz, calculates final score/percentage, and restarts cleanly', () => {
    const questions = generateQuizQuestions(SAMPLE_DECK_CARDS.slice(0, 3), 'all', {
      shuffle: identityShuffle,
    });
    let state = createQuizSession('d1', 'Core Deck', questions, 'all');

    // Q1: correct
    let q = getCurrentQuizQuestion(state);
    state = selectQuizOption(state, q.options.find((o) => o.isCorrect).id);
    state = submitQuizAnswer(state);
    state = goToNextQuizQuestion(state);

    // Q2: incorrect
    q = getCurrentQuizQuestion(state);
    state = selectQuizOption(state, q.options.find((o) => !o.isCorrect).id);
    state = submitQuizAnswer(state);
    const wrongSubmission = getQuizSubmissionForCurrentQuestion(state);
    assert.equal(wrongSubmission?.isCorrect, false);
    assert.equal(wrongSubmission?.correctAnswer, 'Beta');
    state = goToNextQuizQuestion(state);

    // Q3: correct -> complete
    q = getCurrentQuizQuestion(state);
    assert.equal(getQuizProgress(state).isLastQuestion, true);
    state = selectQuizOption(state, q.options.find((o) => o.isCorrect).id);
    state = submitQuizAnswer(state);
    state = goToNextQuizQuestion(state);

    assert.equal(state.isComplete, true);
    assert.equal(getCurrentQuizQuestion(state), null);
    assert.equal(getQuizProgress(state).percentage, 100);
    assert.deepEqual(calculateQuizScore(state), {
      totalQuestions: 3,
      answeredCount: 3,
      correctCount: 2,
      incorrectCount: 1,
      score: 2,
      percentage: 67,
    });

    // Restart clears progress and submissions.
    state = restartQuizSession(state);
    assert.equal(state.isComplete, false);
    assert.equal(state.currentIndex, 0);
    assert.equal(state.selectedOptionId, null);
    assert.equal(calculateQuizScore(state).answeredCount, 0);
    assert.equal(calculateQuizScore(state).percentage, 0);
  });

  it('runs a difficulty-filtered quiz from real SQLite flashcards', async () => {
    const services = await getFlashcardPersistenceServices(async () =>
      createNodeSqliteClient(':memory:')
    );

    const deck = await services.deckService.createDeck({ title: 'Web Dev' });
    await services.flashcardService.createCard({
      deckId: deck.id,
      question: 'HTML stands for?',
      answer: 'HyperText Markup Language',
      difficulty: 'easy',
    });
    await services.flashcardService.createCard({
      deckId: deck.id,
      question: 'CSS handles?',
      answer: 'Presentation and layout',
      difficulty: 'easy',
    });
    await services.flashcardService.createCard({
      deckId: deck.id,
      question: 'What is a closure?',
      answer: 'A function capturing its lexical scope',
      difficulty: 'hard',
    });

    const cards = await services.flashcardService.getCardsByDeckId(deck.id);
    const readiness = evaluateQuizReadiness(cards, 'hard');
    assert.equal(readiness.canStart, true);
    assert.equal(readiness.questionCount, 1);
    assert.equal(readiness.optionCount, 3);

    const questions = generateQuizQuestions(cards, 'hard', {
      shuffle: identityShuffle,
    });
    let session = createQuizSession(deck.id, deck.title, questions, 'hard');
    const question = getCurrentQuizQuestion(session);
    assert.equal(question.difficulty, 'hard');
    assert.equal(question.options.length, 3);

    session = selectQuizOption(session, question.options.find((o) => o.isCorrect).id);
    session = submitQuizAnswer(session);
    session = goToNextQuizQuestion(session);

    assert.equal(session.isComplete, true);
    assert.equal(calculateQuizScore(session).percentage, 100);
    assert.equal((await services.flashcardService.getCardsByDeckId(deck.id)).length, 3);
  });
});
