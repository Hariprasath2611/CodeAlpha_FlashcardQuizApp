import { useLocalSearchParams } from 'expo-router';

import { StudySessionScreen } from '@/features/flashcards';

export default function StudyDeckRoute() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const normalizedDeckId = typeof deckId === 'string' ? deckId : '';

  return <StudySessionScreen deckId={normalizedDeckId} />;
}
