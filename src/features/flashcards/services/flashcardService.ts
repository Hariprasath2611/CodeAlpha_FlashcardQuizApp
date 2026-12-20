import {
  DatabaseNotConfiguredError,
  getDatabaseStatus,
  type FlashcardRepository,
} from '@/database';
import type {
  CreateFlashcardInput,
  Flashcard,
  FlashcardDeck,
  UpdateFlashcardInput,
} from '@/types';

import type { FlashcardModuleInfo } from '../types';

export interface FlashcardService {
  getModuleInfo(): FlashcardModuleInfo;
  getDecks(): Promise<readonly FlashcardDeck[]>;
  getCardsByDeckId(deckId: string): Promise<readonly Flashcard[]>;
  createCard(input: CreateFlashcardInput): Promise<Flashcard>;
  updateCard(cardId: string, input: UpdateFlashcardInput): Promise<Flashcard>;
  deleteCard(cardId: string): Promise<void>;
}

/**
 * Business-logic layer for the flashcards feature.
 * Accepts an optional repository so SQLite can be injected later without modifying UI screens.
 */
export function createFlashcardService(repository?: FlashcardRepository): FlashcardService {
  const requireRepository = (operation: string): FlashcardRepository => {
    if (!repository) {
      throw new DatabaseNotConfiguredError(operation);
    }
    return repository;
  };

  return {
    getModuleInfo(): FlashcardModuleInfo {
      const dbStatus = getDatabaseStatus();

      return {
        title: 'Flashcards Module',
        databaseName: dbStatus.databaseName,
        schemaVersion: dbStatus.schemaVersion,
        storageStatusLabel: dbStatus.initialized
          ? 'Connected'
          : 'SQLite schema prepared (not yet connected)',
      };
    },

    getDecks(): Promise<readonly FlashcardDeck[]> {
      return requireRepository('getDecks').getDecks();
    },

    getCardsByDeckId(deckId: string): Promise<readonly Flashcard[]> {
      return requireRepository('getCardsByDeckId').getCardsByDeckId(deckId);
    },

    createCard(input: CreateFlashcardInput): Promise<Flashcard> {
      const normalizedInput: CreateFlashcardInput = {
        ...input,
        question: input.question.trim(),
        answer: input.answer.trim(),
        hint: input.hint?.trim() || undefined,
      };
      return requireRepository('createCard').createCard(normalizedInput);
    },

    updateCard(cardId: string, input: UpdateFlashcardInput): Promise<Flashcard> {
      const normalizedInput: UpdateFlashcardInput = {
        ...input,
        question: input.question?.trim(),
        answer: input.answer?.trim(),
        hint: input.hint?.trim() || undefined,
      };
      return requireRepository('updateCard').updateCard(cardId, normalizedInput);
    },

    deleteCard(cardId: string): Promise<void> {
      return requireRepository('deleteCard').deleteCard(cardId);
    },
  };
}

export const flashcardService = createFlashcardService();
