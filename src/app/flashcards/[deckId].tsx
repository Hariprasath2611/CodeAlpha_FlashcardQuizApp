import { useLocalSearchParams } from 'expo-router';

import { DeckDetailScreen } from '@/features/flashcards';

export default function DeckDetailRoute() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const normalizedDeckId = typeof deckId === 'string' ? deckId : '';

  return <DeckDetailScreen deckId={normalizedDeckId} />;
}
