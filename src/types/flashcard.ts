export type FlashcardDifficulty = 'easy' | 'medium' | 'hard';

export interface Flashcard {
  readonly id: string;
  readonly deckId: string;
  readonly question: string;
  readonly answer: string;
  readonly difficulty: FlashcardDifficulty;
  readonly hint?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface FlashcardDeck {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly cardCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateDeckInput {
  readonly title: string;
  readonly description?: string;
}

export interface UpdateDeckInput {
  readonly title?: string;
  readonly description?: string;
}

export interface CreateFlashcardInput {
  readonly deckId: string;
  readonly question: string;
  readonly answer: string;
  readonly difficulty?: FlashcardDifficulty;
  readonly hint?: string;
}

export interface UpdateFlashcardInput {
  readonly question?: string;
  readonly answer?: string;
  readonly difficulty?: FlashcardDifficulty;
  readonly hint?: string;
}

export interface QuizSessionSummary {
  readonly deckId: string;
  readonly totalCards: number;
  readonly reviewedCards: number;
  readonly correctCount: number;
  readonly completedAt: string;
}
