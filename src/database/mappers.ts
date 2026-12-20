import type { Flashcard, FlashcardDeck, FlashcardDifficulty } from '../types';

export interface DeckRow {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly card_count?: number;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface FlashcardRow {
  readonly id: string;
  readonly deck_id: string;
  readonly question: string;
  readonly answer: string;
  readonly difficulty: string;
  readonly hint: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

const VALID_DIFFICULTIES: readonly FlashcardDifficulty[] = ['easy', 'medium', 'hard'];

export function isFlashcardDifficulty(value: string): value is FlashcardDifficulty {
  return (VALID_DIFFICULTIES as readonly string[]).includes(value);
}

export function mapDeckRowToDomain(row: DeckRow): FlashcardDeck {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    cardCount: row.card_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapFlashcardRowToDomain(row: FlashcardRow): Flashcard {
  if (!isFlashcardDifficulty(row.difficulty)) {
    throw new Error(
      `Invalid flashcard difficulty "${row.difficulty}" for card "${row.id}".`
    );
  }

  return {
    id: row.id,
    deckId: row.deck_id,
    question: row.question,
    answer: row.answer,
    difficulty: row.difficulty,
    hint: row.hint ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
