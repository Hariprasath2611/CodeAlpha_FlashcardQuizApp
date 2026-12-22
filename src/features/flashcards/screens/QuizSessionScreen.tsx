import { Stack, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { EmptyState, PrimaryButton, ScreenContainer, StatusBadge } from '@/components';
import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import { ROUTES, getDeckRoute } from '@/navigation';

import { QuizFeedbackCard } from '../components/QuizFeedbackCard';
import {
  QuizOptionButton,
  type QuizOptionVisualState,
} from '../components/QuizOptionButton';
import { QuizProgressBar } from '../components/QuizProgressBar';
import { QuizQuestionCard } from '../components/QuizQuestionCard';
import { QuizResultCard } from '../components/QuizResultCard';
import { useQuizSession } from '../hooks/useQuizSession';
import { getDifficultyFilterLabel } from '../services/quizQuestionGenerator';
import type { QuizDifficultyFilter } from '../services/quizSession';

export interface QuizSessionScreenProps {
  readonly deckId: string;
  readonly difficultyFilter: QuizDifficultyFilter;
}

const OPTION_LETTERS: readonly string[] = ['A', 'B', 'C', 'D'];

export function QuizSessionScreen({
  deckId,
  difficultyFilter,
}: QuizSessionScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const {
    dbStatus,
    dbErrorMessage,
    retryDatabase,
    loadStatus,
    loadErrorMessage,
    readiness,
    deck,
    session,
    currentQuestion,
    submission,
    progress,
    score,
    selectOption,
    submitAnswer,
    nextQuestion,
    restart,
    reload,
  } = useQuizSession(deckId, difficultyFilter);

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

  const handleChooseAnotherDeck = () => {
    router.replace(ROUTES.QUIZ_SETUP);
  };

  const isLoading =
    dbStatus === 'initializing' || (dbStatus === 'ready' && loadStatus === 'loading');

  return (
    <>
      <Stack.Screen options={{ title: deck ? `Quiz: ${deck.title}` : 'Quiz' }} />

      {isLoading ? (
        <ScreenContainer contentStyle={styles.loadingCentered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Preparing quiz questions...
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
            title="Unable to start quiz"
            message={loadErrorMessage ?? 'Something went wrong while preparing the quiz.'}
            actionLabel="Retry"
            onAction={() => {
              void reload();
            }}
          />
          <PrimaryButton
            label="Choose Another Deck"
            variant="secondary"
            onPress={handleChooseAnotherDeck}
          />
        </ScreenContainer>
      ) : loadStatus === 'not_found' || !session ? (
        loadStatus === 'insufficient_data' ? (
          <ScreenContainer contentStyle={styles.centered}>
            <EmptyState
              title="Not enough quiz options"
              message={
                readiness?.message ??
                'Add at least 2 flashcards with distinct answers before starting a quiz.'
              }
              actionLabel="Back to Deck"
              onAction={handleBackToDeck}
            />
            <PrimaryButton
              label="Choose Another Deck"
              variant="secondary"
              onPress={handleChooseAnotherDeck}
            />
          </ScreenContainer>
        ) : (
          <ScreenContainer contentStyle={styles.centered}>
            <EmptyState
              title="Deck not found"
              message="This deck may have been deleted or is no longer available."
              actionLabel="Back to Decks"
              onAction={handleBackToDecks}
            />
          </ScreenContainer>
        )
      ) : session.isComplete && score ? (
        <ScreenContainer contentStyle={styles.centered}>
          <QuizResultCard
            deckTitle={session.deckTitle}
            difficultyFilter={session.difficultyFilter}
            score={score}
            onRestart={restart}
            onBackToDeck={handleBackToDeck}
          />
        </ScreenContainer>
      ) : currentQuestion ? (
        <ScreenContainer contentStyle={styles.container}>
          <View style={styles.header}>
            <StatusBadge
              label={`Quiz · ${getDifficultyFilterLabel(session.difficultyFilter)}`}
            />
            <Text style={[Typography.subtitle, { color: colors.text }]} numberOfLines={2}>
              {session.deckTitle}
            </Text>
            {progress && score ? (
              <QuizProgressBar progress={progress} score={score} />
            ) : null}
          </View>

          <QuizQuestionCard question={currentQuestion} />

          <View style={styles.optionsList}>
            {currentQuestion.options.map((option, index) => {
              const isSelected = session.selectedOptionId === option.id;
              let visualState: QuizOptionVisualState = 'idle';

              if (submission) {
                if (option.isCorrect) {
                  visualState = 'correct';
                } else if (option.id === submission.selectedOptionId) {
                  visualState = 'incorrect';
                } else {
                  visualState = 'disabled';
                }
              } else if (isSelected) {
                visualState = 'selected';
              }

              return (
                <QuizOptionButton
                  key={option.id}
                  labelLetter={OPTION_LETTERS[index] ?? String(index + 1)}
                  text={option.text}
                  visualState={visualState}
                  selected={isSelected}
                  disabled={Boolean(submission)}
                  onPress={() => selectOption(option.id)}
                />
              );
            })}
          </View>

          {submission ? <QuizFeedbackCard submission={submission} /> : null}

          {submission ? (
            <PrimaryButton
              label={progress?.isLastQuestion ? 'View Results' : 'Next Question'}
              onPress={nextQuestion}
            />
          ) : (
            <PrimaryButton
              label="Submit Answer"
              disabled={!session.selectedOptionId}
              onPress={submitAnswer}
            />
          )}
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
  optionsList: {
    gap: Spacing.sm,
  },
});
