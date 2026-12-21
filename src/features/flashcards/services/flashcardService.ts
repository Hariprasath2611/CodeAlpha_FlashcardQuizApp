import {
  DatabaseNotConfiguredError,
  getDatabaseStatus,
  isFlashcardDifficulty,
  type FlashcardRepository,
} from '@/database';
import type {
  CreateFlashcardInput,
  Flashcard,
  FlashcardDeck,
  UpdateFlashcardInput,
} from '@/types';
import { isBlank, normalizeOptionalText, type ValidationIssue } from '@/utils';

import type { FlashcardModuleInfo } from '../types';

export class FlashcardValidationError extends Error {
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(issues.map((issue) => `${issue.field}: ${issue.message}`).join('; '));
    this.name = 'FlashcardValidationError';
    this.issues = issues;
  }
}

export function validateCreateFlashcardInput(
  input: CreateFlashcardInput
): CreateFlashcardInput {
  const issues: ValidationIssue[] = [];

  if (isBlank(input.deckId)) {
    issues.push({ field: 'deckId', message: 'Deck ID is required.' });
  }
  if (isBlank(input.question)) {
    issues.push({ field: 'question', message: 'Question cannot be empty.' });
  }
  if (isBlank(input.answer)) {
    issues.push({ field: 'answer', message: 'Answer cannot be empty.' });
  }
  if (input.difficulty !== undefined && !isFlashcardDifficulty(input.difficulty)) {
    issues.push({
      field: 'difficulty',
      message: 'Difficulty must be easy, medium, or hard.',
    });
  }

  if (issues.length > 0) {
    throw new FlashcardValidationError(issues);
  }

  return {
    ...input,
    deckId: input.deckId.trim(),
    question: input.question.trim(),
    answer: input.answer.trim(),
    hint: normalizeOptionalText(input.hint),
  };
}

export function validateUpdateFlashcardInput(
  cardId: string,
  input: UpdateFlashcardInput
): UpdateFlashcardInput {
  const issues: ValidationIssue[] = [];

  if (isBlank(cardId)) {
    issues.push({ field: 'cardId', message: 'Card ID is required.' });
  }
  if (input.question !== undefined && isBlank(input.question)) {
    issues.push({ field: 'question', message: 'Question cannot be empty.' });
  }
  if (input.answer !== undefined && isBlank(input.answer)) {
    issues.push({ field: 'answer', message: 'Answer cannot be empty.' });
  }
  if (input.difficulty !== undefined && !isFlashcardDifficulty(input.difficulty)) {
    issues.push({
      field: 'difficulty',
      message: 'Difficulty must be easy, medium, or hard.',
    });
  }

  if (issues.length > 0) {
    throw new FlashcardValidationError(issues);
  }

  const hasHintUpdate = Object.prototype.hasOwnProperty.call(input, 'hint');

  return {
    ...input,
    question: input.question?.trim(),
    answer: input.answer?.trim(),
    ...(hasHintUpdate ? { hint: normalizeOptionalText(input.hint) } : {}),
  };
}

export interface FlashcardService {
  getModuleInfo(): FlashcardModuleInfo;
  getDecks(): Promise<readonly FlashcardDeck[]>;
  getCardsByDeckId(deckId: string): Promise<readonly Flashcard[]>;
  getCardById(cardId: string): Promise<Flashcard | null>;
  createCard(input: CreateFlashcardInput): Promise<Flashcard>;
  updateCard(cardId: string, input: UpdateFlashcardInput): Promise<Flashcard>;
  deleteCard(cardId: string): Promise<void>;
  deleteCardsByDeckId(deckId: string): Promise<number>;
}

/**
 * Business-logic layer for the flashcards feature.
 * Accepts an optional repository so SQLite can be injected without modifying UI screens.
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
      let storageStatusLabel = 'SQLite not yet initialized';
      if (dbStatus.initialized) {
        storageStatusLabel = 'Connected (SQLite)';
      } else if (dbStatus.error) {
        storageStatusLabel = `Initialization error: ${dbStatus.error}`;
      }

      return {
        title: 'Flashcards Module',
        databaseName: dbStatus.databaseName,
        schemaVersion: dbStatus.schemaVersion,
        storageStatusLabel,
      };
    },

    getDecks(): Promise<readonly FlashcardDeck[]> {
      return requireRepository('getDecks').getDecks();
    },

    getCardsByDeckId(deckId: string): Promise<readonly Flashcard[]> {
      if (isBlank(deckId)) {
        throw new FlashcardValidationError([
          { field: 'deckId', message: 'Deck ID is required.' },
        ]);
      }
      return requireRepository('getCardsByDeckId').getCardsByDeckId(deckId.trim());
    },

    getCardById(cardId: string): Promise<Flashcard | null> {
      if (isBlank(cardId)) {
        throw new FlashcardValidationError([
          { field: 'cardId', message: 'Card ID is required.' },
        ]);
      }
      return requireRepository('getCardById').getCardById(cardId.trim());
    },

    createCard(input: CreateFlashcardInput): Promise<Flashcard> {
      const normalizedInput = validateCreateFlashcardInput(input);
      return requireRepository('createCard').createCard(normalizedInput);
    },

    updateCard(cardId: string, input: UpdateFlashcardInput): Promise<Flashcard> {
      const normalizedInput = validateUpdateFlashcardInput(cardId, input);
      return requireRepository('updateCard').updateCard(cardId.trim(), normalizedInput);
    },

    deleteCard(cardId: string): Promise<void> {
      if (isBlank(cardId)) {
        throw new FlashcardValidationError([
          { field: 'cardId', message: 'Card ID is required.' },
        ]);
      }
      return requireRepository('deleteCard').deleteCard(cardId.trim());
    },

    deleteCardsByDeckId(deckId: string): Promise<number> {
      if (isBlank(deckId)) {
        throw new FlashcardValidationError([
          { field: 'deckId', message: 'Deck ID is required.' },
        ]);
      }
      return requireRepository('deleteCardsByDeckId').deleteCardsByDeckId(deckId.trim());
    },
  };
}

export const flashcardService = createFlashcardService();
