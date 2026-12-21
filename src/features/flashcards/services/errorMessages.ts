import {
  DatabaseInitializationError,
  DatabaseNotConfiguredError,
  DuplicateEntityError,
  EntityNotFoundError,
} from '@/database';

import { DeckValidationError } from './deckService';
import { FlashcardValidationError } from './flashcardService';

/**
 * Converts domain, validation, and database errors into clear user-facing messages.
 */
export function toUserErrorMessage(
  error: unknown,
  fallback = 'Something went wrong while accessing your flashcards.'
): string {
  if (error instanceof DeckValidationError || error instanceof FlashcardValidationError) {
    return error.issues.map((issue) => issue.message).join('\n');
  }

  if (
    error instanceof DuplicateEntityError ||
    error instanceof EntityNotFoundError ||
    error instanceof DatabaseInitializationError ||
    error instanceof DatabaseNotConfiguredError
  ) {
    return error.message;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}
