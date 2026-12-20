import type { CreateDeckInput, FlashcardDeck, UpdateDeckInput } from '@/types';

/**
 * Data-access contract for flashcard decks.
 * Implement this interface with expo-sqlite once local persistence is added.
 */
export interface DeckRepository {
  getAllDecks(): Promise<readonly FlashcardDeck[]>;
  getDeckById(deckId: string): Promise<FlashcardDeck | null>;
  createDeck(input: CreateDeckInput): Promise<FlashcardDeck>;
  updateDeck(deckId: string, input: UpdateDeckInput): Promise<FlashcardDeck>;
  deleteDeck(deckId: string): Promise<void>;
}
