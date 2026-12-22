import { useLocalSearchParams } from 'expo-router';

import {
  QuizSessionScreen,
  normalizeQuizDifficultyFilter,
} from '@/features/flashcards';

export default function QuizDeckRoute() {
  const { deckId, difficulty } = useLocalSearchParams<{
    deckId?: string;
    difficulty?: string;
  }>();
  const normalizedDeckId = typeof deckId === 'string' ? deckId : '';
  const normalizedDifficulty = normalizeQuizDifficultyFilter(difficulty);

  return (
    <QuizSessionScreen
      deckId={normalizedDeckId}
      difficultyFilter={normalizedDifficulty}
    />
  );
}
