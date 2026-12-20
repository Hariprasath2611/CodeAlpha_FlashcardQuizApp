import type {
  CreateFlashcardInput,
  Flashcard,
  FlashcardDeck,
  UpdateFlashcardInput,
} from '@/types';

/**
 * Data-access contract for flashcard decks and cards.
 * Implement this interface with expo-sqlite once local persistence is added.
 */
export interface FlashcardRepository {
  getDecks(): Promise<readonly FlashcardDeck[]>;
  getCardsByDeckId(deckId: string): Promise<readonly Flashcard[]>;
  getCardById(cardId: string): Promise<Flashcard | null>;
  createCard(input: CreateFlashcardInput): Promise<Flashcard>;
  updateCard(cardId: string, input: UpdateFlashcardInput): Promise<Flashcard>;
  deleteCard(cardId: string): Promise<void>;
}
