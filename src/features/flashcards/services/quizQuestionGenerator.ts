import type { Flashcard, FlashcardDifficulty } from '../types';
import {
  MAX_QUIZ_OPTIONS,
  MIN_QUIZ_UNIQUE_ANSWERS,
  type QuizDifficultyFilter,
  type QuizOption,
  type QuizQuestion,
} from './quizSession';

export type ShuffleFn = <T>(items: readonly T[]) => T[];

export type DifficultyCounts = Readonly<Record<QuizDifficultyFilter, number>>;

export type QuizReadinessReason =
  | 'ready'
  | 'empty_deck'
  | 'empty_filter'
  | 'insufficient_unique_answers';

export interface QuizReadiness {
  readonly canStart: boolean;
  readonly reason: QuizReadinessReason;
  readonly message: string;
  readonly questionCount: number;
  readonly uniqueAnswerCount: number;
  readonly optionCount: number;
}

export interface GenerateQuizOptions {
  readonly shuffle?: ShuffleFn;
}

const VALID_FILTERS: readonly QuizDifficultyFilter[] = ['all', 'easy', 'medium', 'hard'];

export function isQuizDifficultyFilter(value: unknown): value is QuizDifficultyFilter {
  return (
    typeof value === 'string' &&
    (VALID_FILTERS as readonly string[]).includes(value)
  );
}

export function normalizeQuizDifficultyFilter(
  value: unknown
): QuizDifficultyFilter {
  return isQuizDifficultyFilter(value) ? value : 'all';
}

export function normalizeAnswerKey(answer: string): string {
  return answer.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = result[i];
    const swap = result[j];
    if (current !== undefined && swap !== undefined) {
      result[i] = swap;
      result[j] = current;
    }
  }
  return result;
}

export function filterValidQuizCards(
  cards: readonly Flashcard[]
): readonly Flashcard[] {
  return cards.filter(
    (card) => card.question.trim().length > 0 && card.answer.trim().length > 0
  );
}

export function getDifficultyCounts(cards: readonly Flashcard[]): DifficultyCounts {
  const validCards = filterValidQuizCards(cards);
  let easy = 0;
  let medium = 0;
  let hard = 0;

  for (const card of validCards) {
    if (card.difficulty === 'easy') {
      easy += 1;
    } else if (card.difficulty === 'medium') {
      medium += 1;
    } else if (card.difficulty === 'hard') {
      hard += 1;
    }
  }

  return {
    all: validCards.length,
    easy,
    medium,
    hard,
  };
}

export function filterCardsByDifficulty(
  cards: readonly Flashcard[],
  filter: QuizDifficultyFilter
): readonly Flashcard[] {
  const validCards = filterValidQuizCards(cards);
  if (filter === 'all') {
    return [...validCards];
  }
  return validCards.filter((card) => card.difficulty === filter);
}

export function getUniqueAnswers(cards: readonly Flashcard[]): readonly string[] {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const card of cards) {
    const trimmed = card.answer.trim();
    if (trimmed.length === 0) {
      continue;
    }
    const key = normalizeAnswerKey(trimmed);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(trimmed);
    }
  }

  return unique;
}

export function evaluateQuizReadiness(
  deckCards: readonly Flashcard[],
  filter: QuizDifficultyFilter = 'all'
): QuizReadiness {
  const validDeckCards = filterValidQuizCards(deckCards);
  if (validDeckCards.length === 0) {
    return {
      canStart: false,
      reason: 'empty_deck',
      message: 'Add flashcards to this deck before starting a quiz.',
      questionCount: 0,
      uniqueAnswerCount: 0,
      optionCount: 0,
    };
  }

  const filteredCards = filterCardsByDifficulty(validDeckCards, filter);
  if (filteredCards.length === 0) {
    return {
      canStart: false,
      reason: 'empty_filter',
      message: `No ${filter} flashcards are available in this deck.`,
      questionCount: 0,
      uniqueAnswerCount: getUniqueAnswers(validDeckCards).length,
      optionCount: 0,
    };
  }

  const uniqueAnswers = getUniqueAnswers(validDeckCards);
  if (uniqueAnswers.length < MIN_QUIZ_UNIQUE_ANSWERS) {
    return {
      canStart: false,
      reason: 'insufficient_unique_answers',
      message:
        'At least 2 flashcards with distinct answers are needed to create multiple-choice options.',
      questionCount: filteredCards.length,
      uniqueAnswerCount: uniqueAnswers.length,
      optionCount: uniqueAnswers.length,
    };
  }

  return {
    canStart: true,
    reason: 'ready',
    message: `Ready with ${filteredCards.length} question${filteredCards.length === 1 ? '' : 's'}.`,
    questionCount: filteredCards.length,
    uniqueAnswerCount: uniqueAnswers.length,
    optionCount: Math.min(MAX_QUIZ_OPTIONS, uniqueAnswers.length),
  };
}

function collectDistractors(
  targetCard: Flashcard,
  allDeckCards: readonly Flashcard[],
  neededCount: number,
  shuffle: ShuffleFn
): readonly string[] {
  const correctKey = normalizeAnswerKey(targetCard.answer);
  const usedKeys = new Set<string>([correctKey]);

  const sameDifficultyPool = shuffle(
    allDeckCards.filter(
      (card) =>
        card.id !== targetCard.id && card.difficulty === targetCard.difficulty
    )
  );

  const otherDifficultyPool = shuffle(
    allDeckCards.filter(
      (card) =>
        card.id !== targetCard.id && card.difficulty !== targetCard.difficulty
    )
  );

  const distractors: string[] = [];

  for (const candidate of [...sameDifficultyPool, ...otherDifficultyPool]) {
    if (distractors.length >= neededCount) {
      break;
    }

    const answer = candidate.answer.trim();
    if (answer.length === 0) {
      continue;
    }

    const key = normalizeAnswerKey(answer);
    if (usedKeys.has(key)) {
      continue;
    }

    usedKeys.add(key);
    distractors.push(answer);
  }

  return distractors;
}

export class QuizGenerationError extends Error {
  readonly reason: QuizReadinessReason;

  constructor(readiness: QuizReadiness) {
    super(readiness.message);
    this.name = 'QuizGenerationError';
    this.reason = readiness.reason;
  }
}

/**
 * Generates multiple-choice quiz questions from real flashcards in the deck.
 * Prioritizes same-difficulty distractors and never invents fake answers.
 */
export function generateQuizQuestions(
  deckCards: readonly Flashcard[],
  filter: QuizDifficultyFilter = 'all',
  options: GenerateQuizOptions = {}
): readonly QuizQuestion[] {
  const readiness = evaluateQuizReadiness(deckCards, filter);
  if (!readiness.canStart) {
    throw new QuizGenerationError(readiness);
  }

  const shuffle = options.shuffle ?? fisherYatesShuffle;
  const validDeckCards = filterValidQuizCards(deckCards);
  const targetCards = shuffle(filterCardsByDifficulty(validDeckCards, filter));
  const maxDistractors = MAX_QUIZ_OPTIONS - 1;

  return targetCards.map((card): QuizQuestion => {
    const correctAnswer = card.answer.trim();
    const distractors = collectDistractors(card, validDeckCards, maxDistractors, shuffle);

    const rawOptions: QuizOption[] = [
      {
        id: `${card.id}_correct`,
        text: correctAnswer,
        isCorrect: true,
      },
      ...distractors.map((text, index) => ({
        id: `${card.id}_distractor_${index}`,
        text,
        isCorrect: false,
      })),
    ];

    return {
      cardId: card.id,
      question: card.question,
      correctAnswer,
      difficulty: card.difficulty,
      hint: card.hint,
      options: shuffle(rawOptions),
    };
  });
}

export function getDifficultyFilterLabel(filter: QuizDifficultyFilter): string {
  const labels: Record<QuizDifficultyFilter, string> = {
    all: 'All Cards',
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  };
  return labels[filter];
}

export const QUIZ_DIFFICULTY_FILTERS: readonly QuizDifficultyFilter[] = [
  'all',
  'easy',
  'medium',
  'hard',
] as readonly (QuizDifficultyFilter | FlashcardDifficulty)[];
