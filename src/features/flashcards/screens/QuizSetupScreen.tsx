import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  StatusBadge,
  SurfaceCard,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useAppDatabase, useTheme } from '@/hooks';
import { ROUTES, getDeckRoute, getQuizDeckRoute } from '@/navigation';
import type { Flashcard, FlashcardDeck } from '@/types';

import { toUserErrorMessage } from '../services/errorMessages';
import { formatCardCount } from '../services/formatting';
import { getFlashcardPersistenceServices } from '../services/persistence';
import {
  QUIZ_DIFFICULTY_FILTERS,
  evaluateQuizReadiness,
  getDifficultyCounts,
  getDifficultyFilterLabel,
} from '../services/quizQuestionGenerator';
import type { QuizDifficultyFilter } from '../services/quizSession';

export interface QuizSetupScreenProps {
  readonly initialDeckId?: string;
}

export function QuizSetupScreen({ initialDeckId }: QuizSetupScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { state: dbState, retry: retryDatabase } = useAppDatabase();

  const [decks, setDecks] = useState<readonly FlashcardDeck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>(initialDeckId ?? '');
  const [selectedDeckCards, setSelectedDeckCards] = useState<readonly Flashcard[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<QuizDifficultyFilter>('all');
  const [loading, setLoading] = useState(true);
  const [loadingCards, setLoadingCards] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedDeckIdRef = useRef<string>(initialDeckId ?? '');
  const decksRequestIdRef = useRef(0);
  const cardsRequestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadCardsForDeck = useCallback(async (deckId: string) => {
    const requestId = cardsRequestIdRef.current + 1;
    cardsRequestIdRef.current = requestId;

    if (deckId.trim().length === 0) {
      if (mountedRef.current && requestId === cardsRequestIdRef.current) {
        setSelectedDeckCards([]);
        setLoadingCards(false);
      }
      return;
    }

    setLoadingCards(true);
    try {
      const services = await getFlashcardPersistenceServices();
      const loadedCards = await services.flashcardService.getCardsByDeckId(deckId);
      if (mountedRef.current && requestId === cardsRequestIdRef.current) {
        setSelectedDeckCards(loadedCards);
      }
    } catch (error: unknown) {
      if (mountedRef.current && requestId === cardsRequestIdRef.current) {
        setErrorMessage(toUserErrorMessage(error, 'Failed to load flashcards for quiz.'));
        setSelectedDeckCards([]);
      }
    } finally {
      if (mountedRef.current && requestId === cardsRequestIdRef.current) {
        setLoadingCards(false);
      }
    }
  }, []);

  const loadDecks = useCallback(async () => {
    const requestId = decksRequestIdRef.current + 1;
    decksRequestIdRef.current = requestId;

    setLoading(true);
    setErrorMessage(null);
    try {
      const services = await getFlashcardPersistenceServices();
      const loadedDecks = await services.deckService.getAllDecks();

      if (!mountedRef.current || requestId !== decksRequestIdRef.current) {
        return;
      }

      setDecks(loadedDecks);

      const currentSelection = selectedDeckIdRef.current;
      const defaultDeck =
        loadedDecks.find((deck) => deck.id === currentSelection) ??
        loadedDecks.find((deck) => deck.id === initialDeckId) ??
        loadedDecks.find((deck) => deck.cardCount > 0) ??
        loadedDecks[0] ??
        null;

      if (defaultDeck) {
        selectedDeckIdRef.current = defaultDeck.id;
        setSelectedDeckId(defaultDeck.id);
        await loadCardsForDeck(defaultDeck.id);
      } else {
        selectedDeckIdRef.current = '';
        setSelectedDeckId('');
        setSelectedDeckCards([]);
      }
    } catch (error: unknown) {
      if (mountedRef.current && requestId === decksRequestIdRef.current) {
        setErrorMessage(toUserErrorMessage(error, 'Failed to load decks for quiz.'));
      }
    } finally {
      if (mountedRef.current && requestId === decksRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, [initialDeckId, loadCardsForDeck]);

  useFocusEffect(
    useCallback(() => {
      if (dbState.status === 'ready') {
        void loadDecks();
      }
    }, [dbState.status, loadDecks])
  );

  const handleSelectDeck = (deck: FlashcardDeck) => {
    if (deck.id === selectedDeckIdRef.current) {
      return;
    }
    selectedDeckIdRef.current = deck.id;
    setSelectedDeckId(deck.id);
    setSelectedFilter('all');
    setErrorMessage(null);
    void loadCardsForDeck(deck.id);
  };

  const difficultyCounts = useMemo(
    () => getDifficultyCounts(selectedDeckCards),
    [selectedDeckCards]
  );

  const readiness = useMemo(
    () => evaluateQuizReadiness(selectedDeckCards, selectedFilter),
    [selectedDeckCards, selectedFilter]
  );

  const handleStartQuiz = () => {
    if (!selectedDeckId || !readiness.canStart || loadingCards) {
      return;
    }
    router.push(getQuizDeckRoute(selectedDeckId, selectedFilter));
  };

  const handleOpenSelectedDeck = () => {
    if (!selectedDeckId) {
      return;
    }
    router.push(getDeckRoute(selectedDeckId));
  };

  if (dbState.status === 'initializing' || (dbState.status === 'ready' && loading)) {
    return (
      <ScreenContainer contentStyle={styles.loadingCentered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Loading decks for quiz...
        </Text>
      </ScreenContainer>
    );
  }

  if (dbState.status === 'error') {
    return (
      <ScreenContainer contentStyle={styles.centered}>
        <EmptyState
          title="Database unavailable"
          message={dbState.errorMessage}
          actionLabel="Retry"
          onAction={retryDatabase}
        />
      </ScreenContainer>
    );
  }

  if (decks.length === 0) {
    return (
      <ScreenContainer contentStyle={styles.centered}>
        <EmptyState
          title="No decks available"
          message="Create a deck and add at least 2 flashcards with distinct answers before starting a quiz."
          actionLabel="Back to Decks"
          onAction={() => router.replace(ROUTES.FLASHCARDS)}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer contentStyle={styles.container}>
      <View style={styles.header}>
        <StatusBadge label="Quiz Setup" />
        <Text style={[Typography.title, { color: colors.text }]}>Start a Quiz</Text>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Choose a deck and optionally filter by flashcard difficulty.
        </Text>
      </View>

      {errorMessage ? (
        <SurfaceCard
          style={{
            backgroundColor: colors.dangerSoft,
            borderColor: colors.danger,
          }}>
          <Text style={[Typography.body, { color: colors.dangerSoftText }]}>
            {errorMessage}
          </Text>
          <PrimaryButton
            label="Retry"
            variant="secondary"
            compact
            onPress={() => {
              void loadDecks();
            }}
          />
        </SurfaceCard>
      ) : null}

      <SurfaceCard>
        <Text style={[Typography.subtitle, { color: colors.text }]}>1. Select Deck</Text>
        <View style={styles.deckList}>
          {decks.map((deck) => {
            const selected = deck.id === selectedDeckId;
            return (
              <Pressable
                key={deck.id}
                accessibilityRole="radio"
                accessibilityLabel={`${deck.title}, ${formatCardCount(deck.cardCount)}`}
                accessibilityState={{ selected }}
                onPress={() => handleSelectDeck(deck)}
                style={[
                  styles.deckOption,
                  {
                    backgroundColor: selected
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}>
                <Text
                  style={[
                    Typography.bodyStrong,
                    styles.deckTitle,
                    { color: selected ? colors.primarySoftText : colors.text },
                  ]}
                  numberOfLines={1}>
                  {deck.title}
                </Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {formatCardCount(deck.cardCount)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SurfaceCard>

      <SurfaceCard>
        <Text style={[Typography.subtitle, { color: colors.text }]}>
          2. Filter by Difficulty
        </Text>
        {loadingCards ? (
          <View style={styles.inlineLoading}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Checking flashcards...
            </Text>
          </View>
        ) : (
          <View style={styles.filterGrid}>
            {QUIZ_DIFFICULTY_FILTERS.map((filter) => {
              const count = difficultyCounts[filter];
              const selected = selectedFilter === filter;
              const disabled = count === 0;
              return (
                <Pressable
                  key={filter}
                  accessibilityRole="radio"
                  accessibilityLabel={`${getDifficultyFilterLabel(filter)}, ${formatCardCount(count)}`}
                  accessibilityState={{ selected, disabled }}
                  disabled={disabled}
                  onPress={() => setSelectedFilter(filter)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: selected
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: selected ? colors.primary : colors.border,
                      opacity: disabled ? 0.45 : 1,
                    },
                  ]}>
                  <Text
                    style={[
                      Typography.caption,
                      styles.filterLabel,
                      {
                        color: selected
                          ? colors.primarySoftText
                          : colors.textSecondary,
                      },
                    ]}>
                    {getDifficultyFilterLabel(filter)} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </SurfaceCard>

      <SurfaceCard
        style={{
          backgroundColor: readiness.canStart
            ? colors.primarySoft
            : colors.warningSoft,
          borderColor: readiness.canStart ? colors.primary : colors.warningSoftText,
        }}>
        <Text
          style={[
            Typography.bodyStrong,
            {
              color: readiness.canStart
                ? colors.primarySoftText
                : colors.warningSoftText,
            },
          ]}>
          {readiness.canStart
            ? `${readiness.questionCount} question${readiness.questionCount === 1 ? '' : 's'} · ${readiness.optionCount} options each`
            : 'Cannot start quiz yet'}
        </Text>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>
          {readiness.message}
        </Text>
        {!readiness.canStart && selectedDeckId ? (
          <PrimaryButton
            label="Open Deck to Add Cards"
            variant="secondary"
            compact
            onPress={handleOpenSelectedDeck}
          />
        ) : null}
      </SurfaceCard>

      <PrimaryButton
        label="Start Quiz"
        disabled={!readiness.canStart || loadingCards}
        onPress={handleStartQuiz}
      />
    </ScreenContainer>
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
  deckList: {
    gap: Spacing.sm,
  },
  deckOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  deckTitle: {
    flex: 1,
  },
  inlineLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  filterChip: {
    minHeight: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterLabel: {
    fontWeight: '600',
  },
});
