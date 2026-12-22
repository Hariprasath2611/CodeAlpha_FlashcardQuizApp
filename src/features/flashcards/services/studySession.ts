import type { Flashcard } from '../types';

export type StudyCardSide = 'question' | 'answer';

export interface StudySessionState {
  readonly deckId: string;
  readonly deckTitle: string;
  readonly cards: readonly Flashcard[];
  readonly currentIndex: number;
  readonly side: StudyCardSide;
  readonly isComplete: boolean;
}

export interface StudyProgress {
  readonly currentPosition: number;
  readonly totalCards: number;
  readonly percentage: number;
  readonly isEmpty: boolean;
  readonly isFirstCard: boolean;
  readonly isLastCard: boolean;
  readonly canGoPrevious: boolean;
  readonly canGoNext: boolean;
}

export function createStudySession(
  deckId: string,
  deckTitle: string,
  cards: readonly Flashcard[]
): StudySessionState {
  return {
    deckId,
    deckTitle,
    cards: [...cards],
    currentIndex: 0,
    side: 'question',
    isComplete: false,
  };
}

export function getCurrentStudyCard(state: StudySessionState): Flashcard | null {
  if (state.cards.length === 0 || state.isComplete) {
    return null;
  }

  const clampedIndex = Math.min(Math.max(state.currentIndex, 0), state.cards.length - 1);
  return state.cards[clampedIndex] ?? null;
}

export function getStudyProgress(state: StudySessionState): StudyProgress {
  const totalCards = state.cards.length;

  if (totalCards === 0) {
    return {
      currentPosition: 0,
      totalCards: 0,
      percentage: 0,
      isEmpty: true,
      isFirstCard: true,
      isLastCard: true,
      canGoPrevious: false,
      canGoNext: false,
    };
  }

  const clampedIndex = Math.min(Math.max(state.currentIndex, 0), totalCards - 1);
  const currentPosition = clampedIndex + 1;
  const percentage = state.isComplete
    ? 100
    : Math.round((currentPosition / totalCards) * 100);
  const isFirstCard = clampedIndex === 0;
  const isLastCard = clampedIndex === totalCards - 1;

  return {
    currentPosition,
    totalCards,
    percentage,
    isEmpty: false,
    isFirstCard,
    isLastCard,
    canGoPrevious: !isFirstCard && !state.isComplete,
    canGoNext: !isLastCard && !state.isComplete,
  };
}

export function showStudyAnswer(state: StudySessionState): StudySessionState {
  if (state.cards.length === 0 || state.isComplete || state.side === 'answer') {
    return state;
  }

  return {
    ...state,
    side: 'answer',
  };
}

export function hideStudyAnswer(state: StudySessionState): StudySessionState {
  if (state.cards.length === 0 || state.isComplete || state.side === 'question') {
    return state;
  }

  return {
    ...state,
    side: 'question',
  };
}

export function toggleStudyCardSide(state: StudySessionState): StudySessionState {
  if (state.cards.length === 0 || state.isComplete) {
    return state;
  }

  return {
    ...state,
    side: state.side === 'question' ? 'answer' : 'question',
  };
}

/**
 * Advances to the next card and always resets the visible side to the question.
 * Clamped safely at the final card so the index can never go out of bounds.
 */
export function goToNextStudyCard(state: StudySessionState): StudySessionState {
  if (state.cards.length === 0 || state.isComplete) {
    return state;
  }

  const lastIndex = state.cards.length - 1;
  if (state.currentIndex >= lastIndex) {
    return state;
  }

  return {
    ...state,
    currentIndex: state.currentIndex + 1,
    side: 'question',
  };
}

/**
 * Moves back to the previous card and always resets the visible side to the question.
 * Clamped safely at index 0 so the index can never become negative.
 */
export function goToPreviousStudyCard(state: StudySessionState): StudySessionState {
  if (state.cards.length === 0 || state.isComplete) {
    return state;
  }

  if (state.currentIndex <= 0) {
    return state;
  }

  return {
    ...state,
    currentIndex: state.currentIndex - 1,
    side: 'question',
  };
}

export function completeStudySession(state: StudySessionState): StudySessionState {
  if (state.cards.length === 0 || state.isComplete) {
    return state;
  }

  return {
    ...state,
    currentIndex: state.cards.length - 1,
    side: 'question',
    isComplete: true,
  };
}

export function restartStudySession(state: StudySessionState): StudySessionState {
  return {
    ...state,
    currentIndex: 0,
    side: 'question',
    isComplete: false,
  };
}

/**
 * Safely reconciles an active study session with a freshly loaded list of flashcards
 * (for example, after a card was edited or deleted in another screen).
 */
export function syncStudySessionCards(
  state: StudySessionState,
  deckTitle: string,
  freshCards: readonly Flashcard[]
): StudySessionState {
  if (freshCards.length === 0) {
    return {
      ...state,
      deckTitle,
      cards: [],
      currentIndex: 0,
      side: 'question',
      isComplete: false,
    };
  }

  const previousCard = getCurrentStudyCard(state);
  if (previousCard) {
    const matchingIndex = freshCards.findIndex((card) => card.id === previousCard.id);
    if (matchingIndex !== -1) {
      return {
        ...state,
        deckTitle,
        cards: [...freshCards],
        currentIndex: matchingIndex,
      };
    }
  }

  const clampedIndex = Math.min(Math.max(state.currentIndex, 0), freshCards.length - 1);
  return {
    ...state,
    deckTitle,
    cards: [...freshCards],
    currentIndex: clampedIndex,
    side: 'question',
    isComplete: state.isComplete && previousCard === null,
  };
}
