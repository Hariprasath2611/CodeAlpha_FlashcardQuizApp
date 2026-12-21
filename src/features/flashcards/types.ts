export type {
  CreateDeckInput,
  CreateFlashcardInput,
  Flashcard,
  FlashcardDeck,
  FlashcardDifficulty,
  QuizSessionSummary,
  UpdateDeckInput,
  UpdateFlashcardInput,
} from '@/types';

export interface FlashcardModuleInfo {
  readonly title: string;
  readonly databaseName: string;
  readonly schemaVersion: number;
  readonly storageStatusLabel: string;
}
