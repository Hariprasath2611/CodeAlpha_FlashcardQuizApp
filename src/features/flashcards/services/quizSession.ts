import type { FlashcardDifficulty } from '../types';

export type QuizDifficultyFilter = 'all' | FlashcardDifficulty;

export const MIN_QUIZ_UNIQUE_ANSWERS = 2;
export const MAX_QUIZ_OPTIONS = 4;

export interface QuizOption {
  readonly id: string;
  readonly text: string;
  readonly isCorrect: boolean;
}

export interface QuizQuestion {
  readonly cardId: string;
  readonly question: string;
  readonly correctAnswer: string;
  readonly difficulty: FlashcardDifficulty;
  readonly hint?: string;
  readonly options: readonly QuizOption[];
}

export interface QuizAnswerRecord {
  readonly cardId: string;
  readonly selectedOptionId: string;
  readonly selectedAnswer: string;
  readonly correctAnswer: string;
  readonly isCorrect: boolean;
}

export interface QuizSessionState {
  readonly deckId: string;
  readonly deckTitle: string;
  readonly difficultyFilter: QuizDifficultyFilter;
  readonly questions: readonly QuizQuestion[];
  readonly currentIndex: number;
  readonly selectedOptionId: string | null;
  readonly submissions: Readonly<Record<string, QuizAnswerRecord>>;
  readonly isComplete: boolean;
}

export interface QuizProgress {
  readonly currentPosition: number;
  readonly totalQuestions: number;
  readonly answeredCount: number;
  readonly percentage: number;
  readonly isEmpty: boolean;
  readonly isLastQuestion: boolean;
  readonly hasSubmittedCurrent: boolean;
}

export interface QuizScoreSummary {
  readonly totalQuestions: number;
  readonly answeredCount: number;
  readonly correctCount: number;
  readonly incorrectCount: number;
  readonly score: number;
  readonly percentage: number;
}

export function createQuizSession(
  deckId: string,
  deckTitle: string,
  questions: readonly QuizQuestion[],
  difficultyFilter: QuizDifficultyFilter = 'all'
): QuizSessionState {
  return {
    deckId,
    deckTitle,
    difficultyFilter,
    questions: [...questions],
    currentIndex: 0,
    selectedOptionId: null,
    submissions: {},
    isComplete: false,
  };
}

export function getCurrentQuizQuestion(state: QuizSessionState): QuizQuestion | null {
  if (state.questions.length === 0 || state.isComplete) {
    return null;
  }

  const clampedIndex = Math.min(Math.max(state.currentIndex, 0), state.questions.length - 1);
  return state.questions[clampedIndex] ?? null;
}

export function getQuizSubmissionForCurrentQuestion(
  state: QuizSessionState
): QuizAnswerRecord | null {
  const question = getCurrentQuizQuestion(state);
  if (!question) {
    return null;
  }
  return state.submissions[question.cardId] ?? null;
}

/**
 * Selects a single answer option for the current question.
 * Selection is locked once the current question has been submitted.
 */
export function selectQuizOption(
  state: QuizSessionState,
  optionId: string
): QuizSessionState {
  const question = getCurrentQuizQuestion(state);
  if (!question) {
    return state;
  }

  // Prevent changing selection after submission.
  if (state.submissions[question.cardId]) {
    return state;
  }

  const optionExists = question.options.some((option) => option.id === optionId);
  if (!optionExists) {
    return state;
  }

  if (state.selectedOptionId === optionId) {
    return state;
  }

  return {
    ...state,
    selectedOptionId: optionId,
  };
}

/**
 * Submits the selected option for the current question.
 * Prevents duplicate submissions and duplicate scoring for the same question.
 */
export function submitQuizAnswer(state: QuizSessionState): QuizSessionState {
  const question = getCurrentQuizQuestion(state);
  if (!question || !state.selectedOptionId) {
    return state;
  }

  if (state.submissions[question.cardId]) {
    return state;
  }

  const selectedOption = question.options.find(
    (option) => option.id === state.selectedOptionId
  );
  if (!selectedOption) {
    return state;
  }

  const record: QuizAnswerRecord = {
    cardId: question.cardId,
    selectedOptionId: selectedOption.id,
    selectedAnswer: selectedOption.text,
    correctAnswer: question.correctAnswer,
    isCorrect: selectedOption.isCorrect,
  };

  return {
    ...state,
    submissions: {
      ...state.submissions,
      [question.cardId]: record,
    },
  };
}

/**
 * Advances to the next question after the current question has been submitted.
 * On the final question, transitions to the completion/results state.
 */
export function goToNextQuizQuestion(state: QuizSessionState): QuizSessionState {
  const question = getCurrentQuizQuestion(state);
  if (!question) {
    return state;
  }

  // Require answer submission before moving on so no question is accidentally skipped.
  if (!state.submissions[question.cardId]) {
    return state;
  }

  const lastIndex = state.questions.length - 1;
  if (state.currentIndex >= lastIndex) {
    return {
      ...state,
      selectedOptionId: null,
      isComplete: true,
    };
  }

  const nextIndex = state.currentIndex + 1;
  const nextQuestion = state.questions[nextIndex];
  const existingSubmission = nextQuestion
    ? state.submissions[nextQuestion.cardId]
    : undefined;

  return {
    ...state,
    currentIndex: nextIndex,
    selectedOptionId: existingSubmission?.selectedOptionId ?? null,
  };
}

export function restartQuizSession(
  state: QuizSessionState,
  freshQuestions?: readonly QuizQuestion[]
): QuizSessionState {
  return {
    ...state,
    questions: freshQuestions ? [...freshQuestions] : [...state.questions],
    currentIndex: 0,
    selectedOptionId: null,
    submissions: {},
    isComplete: false,
  };
}

/**
 * Calculates quiz scores directly from recorded unique submissions,
 * making double-counting impossible.
 */
export function calculateQuizScore(state: QuizSessionState): QuizScoreSummary {
  const totalQuestions = state.questions.length;
  let correctCount = 0;
  let incorrectCount = 0;

  for (const question of state.questions) {
    const submission = state.submissions[question.cardId];
    if (!submission) {
      continue;
    }
    if (submission.isCorrect) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  const answeredCount = correctCount + incorrectCount;
  const percentage =
    totalQuestions === 0 ? 0 : Math.round((correctCount / totalQuestions) * 100);

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    incorrectCount,
    score: correctCount,
    percentage,
  };
}

export function getQuizProgress(state: QuizSessionState): QuizProgress {
  const totalQuestions = state.questions.length;

  if (totalQuestions === 0) {
    return {
      currentPosition: 0,
      totalQuestions: 0,
      answeredCount: 0,
      percentage: 0,
      isEmpty: true,
      isLastQuestion: true,
      hasSubmittedCurrent: false,
    };
  }

  const score = calculateQuizScore(state);
  const clampedIndex = Math.min(Math.max(state.currentIndex, 0), totalQuestions - 1);
  const currentQuestion = state.questions[clampedIndex];
  const hasSubmittedCurrent = currentQuestion
    ? Boolean(state.submissions[currentQuestion.cardId])
    : false;
  const currentPosition = clampedIndex + 1;
  const percentage = state.isComplete
    ? 100
    : Math.round((score.answeredCount / totalQuestions) * 100);

  return {
    currentPosition,
    totalQuestions,
    answeredCount: score.answeredCount,
    percentage,
    isEmpty: false,
    isLastQuestion: clampedIndex === totalQuestions - 1,
    hasSubmittedCurrent,
  };
}
