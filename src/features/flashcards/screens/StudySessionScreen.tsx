import { Stack, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { EmptyState, PrimaryButton, ScreenContainer, StatusBadge } from '@/components';
import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import { ROUTES, getDeckRoute } from '@/navigation';

import { StudyCompletionCard } from '../components/StudyCompletionCard';
import { StudyControls } from '../components/StudyControls';
import { StudyFlashcard } from '../components/StudyFlashcard';
import { StudyProgressBar } from '../components/StudyProgressBar';
import { useStudySession } from '../hooks/useStudySession';

export interface StudySessionScreenProps {
  readonly deckId: string;
}

export function StudySessionScreen({ deckId }: StudySessionScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const {
    dbStatus,
    dbErrorMessage,
    retryDatabase,
    loadStatus,
    loadErrorMessage,
    deck,
    session,
    currentCard,
    progress,
    showAnswer,
    hideAnswer,
    toggleSide,
    nextCard,
    previousCard,
    completeSession,
    restart,
    reload,
  } = useStudySession(deckId);

  const handleBackToDeck = () => {
    if (deck) {
      router.replace(getDeckRoute(deck.id));
    } else {
      router.replace(ROUTES.FLASHCARDS);
    }
  };

  const handleBackToDecks = () => {
    router.replace(ROUTES.FLASHCARDS);
  };

  const isLoading =
    dbStatus === 'initializing' || (dbStatus === 'ready' && loadStatus === 'loading');

  return (
    <>
      <Stack.Screen options={{ title: deck ? `Study: ${deck.title}` : 'Study' }} />

      {isLoading ? (
        <ScreenContainer contentStyle={styles.loadingCentered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Preparing study session...
          </Text>
        </ScreenContainer>
      ) : dbStatus === 'error' ? (
        <ScreenContainer contentStyle={styles.centered}>
          <EmptyState
            title="Database unavailable"
            message={dbErrorMessage ?? 'Unable to open local SQLite storage.'}
            actionLabel="Retry"
            onAction={retryDatabase}
          />
        </ScreenContainer>
      ) : loadStatus === 'error' ? (
        <ScreenContainer contentStyle={styles.centered}>
          <EmptyState
            title="Unable to load deck"
            message={loadErrorMessage ?? 'Something went wrong while loading flashcards.'}
            actionLabel="Retry"
            onAction={() => {
              void reload();
            }}
          />
          <PrimaryButton
            label="Back to Decks"
            variant="secondary"
            onPress={handleBackToDecks}
          />
        </ScreenContainer>
      ) : loadStatus === 'not_found' || !session ? (
        <ScreenContainer contentStyle={styles.centered}>
          <EmptyState
            title="Deck not found"
            message="This deck may have been deleted or is no longer available."
            actionLabel="Back to Decks"
            onAction={handleBackToDecks}
          />
        </ScreenContainer>
      ) : session.cards.length === 0 ? (
        <ScreenContainer contentStyle={styles.centered}>
          <EmptyState
            title="No flashcards to study"
            message="Add at least one flashcard to this deck before starting a study session."
            actionLabel="Back to Deck"
            onAction={handleBackToDeck}
          />
        </ScreenContainer>
      ) : session.isComplete ? (
        <ScreenContainer contentStyle={styles.centered}>
          {progress ? <StudyProgressBar progress={progress} /> : null}
          <StudyCompletionCard
            deckTitle={session.deckTitle}
            totalCards={session.cards.length}
            onStudyAgain={restart}
            onBackToDeck={handleBackToDeck}
          />
        </ScreenContainer>
      ) : currentCard ? (
        <ScreenContainer contentStyle={styles.container}>
          <View style={styles.header}>
            <StatusBadge label="Study Mode" />
            <Text style={[Typography.subtitle, { color: colors.text }]} numberOfLines={2}>
              {session.deckTitle}
            </Text>
            {progress ? <StudyProgressBar progress={progress} /> : null}
          </View>

          <StudyFlashcard
            card={currentCard}
            side={session.side}
            onFlip={toggleSide}
          />

          <PrimaryButton
            label={session.side === 'answer' ? 'Hide Answer' : 'Show Answer'}
            accessibilityLabel={
              session.side === 'answer' ? 'Hide answer' : 'Show answer'
            }
            variant={session.side === 'answer' ? 'secondary' : 'primary'}
            onPress={session.side === 'answer' ? hideAnswer : showAnswer}
          />

          {progress ? (
            <StudyControls
              canGoPrevious={progress.canGoPrevious}
              canGoNext={progress.canGoNext}
              isLastCard={progress.isLastCard}
              onPrevious={previousCard}
              onNext={nextCard}
              onFinish={completeSession}
            />
          ) : null}
        </ScreenContainer>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  loadingCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  centered: {
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  container: {
    gap: Spacing.lg,
  },
  header: {
    gap: Spacing.sm,
  },
});
