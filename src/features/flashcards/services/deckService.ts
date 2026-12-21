import {
  DatabaseNotConfiguredError,
  type DeckRepository,
} from '@/database';
import type { CreateDeckInput, FlashcardDeck, UpdateDeckInput } from '@/types';
import { isBlank, type ValidationIssue } from '@/utils';

const MAX_DECK_TITLE_LENGTH = 80;
const MAX_DECK_DESCRIPTION_LENGTH = 300;

export class DeckValidationError extends Error {
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(issues.map((issue) => `${issue.field}: ${issue.message}`).join('; '));
    this.name = 'DeckValidationError';
    this.issues = issues;
  }
}

export function validateCreateDeckInput(input: CreateDeckInput): CreateDeckInput {
  const issues: ValidationIssue[] = [];
  const title = input.title.trim();
  const description = input.description?.trim() ?? '';

  if (isBlank(title)) {
    issues.push({ field: 'title', message: 'Deck title is required.' });
  } else if (title.length > MAX_DECK_TITLE_LENGTH) {
    issues.push({
      field: 'title',
      message: `Deck title must be ${MAX_DECK_TITLE_LENGTH} characters or fewer.`,
    });
  }

  if (description.length > MAX_DECK_DESCRIPTION_LENGTH) {
    issues.push({
      field: 'description',
      message: `Description must be ${MAX_DECK_DESCRIPTION_LENGTH} characters or fewer.`,
    });
  }

  if (issues.length > 0) {
    throw new DeckValidationError(issues);
  }

  return {
    title,
    description,
  };
}

export function validateUpdateDeckInput(
  deckId: string,
  input: UpdateDeckInput
): UpdateDeckInput {
  const issues: ValidationIssue[] = [];

  if (isBlank(deckId)) {
    issues.push({ field: 'deckId', message: 'Deck ID is required.' });
  }

  if (input.title !== undefined) {
    const trimmedTitle = input.title.trim();
    if (isBlank(trimmedTitle)) {
      issues.push({ field: 'title', message: 'Deck title cannot be empty.' });
    } else if (trimmedTitle.length > MAX_DECK_TITLE_LENGTH) {
      issues.push({
        field: 'title',
        message: `Deck title must be ${MAX_DECK_TITLE_LENGTH} characters or fewer.`,
      });
    }
  }

  if (input.description !== undefined && input.description.trim().length > MAX_DECK_DESCRIPTION_LENGTH) {
    issues.push({
      field: 'description',
      message: `Description must be ${MAX_DECK_DESCRIPTION_LENGTH} characters or fewer.`,
    });
  }

  if (issues.length > 0) {
    throw new DeckValidationError(issues);
  }

  const normalized: UpdateDeckInput = {
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.description !== undefined ? { description: input.description.trim() } : {}),
  };

  return normalized;
}

export interface DeckService {
  getAllDecks(): Promise<readonly FlashcardDeck[]>;
  getDeckById(deckId: string): Promise<FlashcardDeck | null>;
  createDeck(input: CreateDeckInput): Promise<FlashcardDeck>;
  updateDeck(deckId: string, input: UpdateDeckInput): Promise<FlashcardDeck>;
  deleteDeck(deckId: string): Promise<void>;
}

/**
 * Business-logic layer for managing flashcard decks.
 */
export function createDeckService(repository?: DeckRepository): DeckService {
  const requireRepository = (operation: string): DeckRepository => {
    if (!repository) {
      throw new DatabaseNotConfiguredError(operation);
    }
    return repository;
  };

  return {
    getAllDecks(): Promise<readonly FlashcardDeck[]> {
      return requireRepository('getAllDecks').getAllDecks();
    },

    getDeckById(deckId: string): Promise<FlashcardDeck | null> {
      if (isBlank(deckId)) {
        throw new DeckValidationError([
          { field: 'deckId', message: 'Deck ID is required.' },
        ]);
      }
      return requireRepository('getDeckById').getDeckById(deckId.trim());
    },

    createDeck(input: CreateDeckInput): Promise<FlashcardDeck> {
      const normalized = validateCreateDeckInput(input);
      return requireRepository('createDeck').createDeck(normalized);
    },

    updateDeck(deckId: string, input: UpdateDeckInput): Promise<FlashcardDeck> {
      const normalized = validateUpdateDeckInput(deckId, input);
      return requireRepository('updateDeck').updateDeck(deckId.trim(), normalized);
    },

    deleteDeck(deckId: string): Promise<void> {
      if (isBlank(deckId)) {
        throw new DeckValidationError([
          { field: 'deckId', message: 'Deck ID is required.' },
        ]);
      }
      return requireRepository('deleteDeck').deleteDeck(deckId.trim());
    },
  };
}

export const deckService = createDeckService();
