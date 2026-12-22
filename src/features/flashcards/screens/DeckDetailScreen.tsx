import { useCallback, useState } from 'react';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import {
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  StatusBadge,
  SurfaceCard,
} from '@/components';
import { Spacing, Typography } from '@/constants';
import { useAppDatabase, useTheme } from '@/hooks';
import { ROUTES, getQuizDeckRoute, getStudyDeckRoute } from '@/navigation';
import type { Flashcard, FlashcardDeck } from '@/types';

import {
  FlashcardFormModal,
  type FlashcardFormValues,
} from '../components/FlashcardFormModal';
import { FlashcardItemCard } from '../components/FlashcardItemCard';
import { toUserErrorMessage } from '../services/errorMessages';
import { getFlashcardPersistenceServices } from '../services/persistence';

export interface DeckDetailScreenProps {
  readonly deckId: string;
}

function formatCardCount(count: number): string {
  return count === 1 ? '1 card' : `${count} cards`;
}

export function DeckDetailScreen({ deckId }: DeckDetailScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { state: dbState, retry: retryDatabase } = useAppDatabase();

  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [cards, setCards] = useState<readonly Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);

  const loadDeckAndCards = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    setNotFound(false);

    if (deckId.trim().length === 0) {
      setDeck(null);
      setCards([]);
      setNotFound(true);
      setLoading(false);
      return;
    }

    try {
      const services = await getFlashcardPersistenceServices();
      const loadedDeck = await services.deckService.getDeckById(deckId);

      if (!loadedDeck) {
        setDeck(null);
        setCards([]);
        setNotFound(true);
        return;
      }

      const loadedCards = await services.flashcardService.getCardsByDeckId(loadedDeck.id);
      setDeck(loadedDeck);
      setCards(loadedCards);
    } catch (error: unknown) {
      setErrorMessage(toUserErrorMessage(error, 'Failed to load flashcards.'));
    } finally {
      setLoading(false);
    }
  }, [deckId]);

  useFocusEffect(
    useCallback(() => {
      if (dbState.status === 'ready') {
        void loadDeckAndCards();
      }
    }, [dbState.status, loadDeckAndCards])
  );

  const handleOpenCreateModal = () => {
    setEditingCard(null);
    setFormVisible(true);
  };

  const handleOpenEditModal = (card: Flashcard) => {
    setEditingCard(card);
    setFormVisible(true);
  };

  const handleSubmitCard = async (values: FlashcardFormValues) => {
    if (!deck) {
      throw new Error('Deck is unavailable.');
    }

    const services = await getFlashcardPersistenceServices();
    if (editingCard) {
      await services.flashcardService.updateCard(editingCard.id, {
        question: values.question,
        answer: values.answer,
        difficulty: values.difficulty,
        hint: values.hint,
      });
    } else {
      await services.flashcardService.createCard({
        deckId: deck.id,
        question: values.question,
        answer: values.answer,
        difficulty: values.difficulty,
        hint: values.hint,
      });
    }

    await loadDeckAndCards();
  };

  const handleConfirmDeleteCard = (card: Flashcard) => {
    Alert.alert('Delete flashcard?', 'This flashcard will be permanently removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              const services = await getFlashcardPersistenceServices();
              await services.flashcardService.deleteCard(card.id);
              await loadDeckAndCards();
            } catch (error: unknown) {
              Alert.alert(
                'Delete failed',
                toUserErrorMessage(error, 'Could not delete flashcard.')
              );
            }
          })();
        },
      },
    ]);
  };

  const handleConfirmDeleteAllCards = () => {
    if (!deck || cards.length === 0) {
      return;
    }

    Alert.alert(
      'Delete all flashcards?',
      `Remove all ${cards.length} flashcards from "${deck.title}"? The deck itself will be kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const services = await getFlashcardPersistenceServices();
                await services.flashcardService.deleteCardsByDeckId(deck.id);
                await loadDeckAndCards();
              } catch (error: unknown) {
                Alert.alert(
                  'Delete failed',
                  toUserErrorMessage(error, 'Could not delete flashcards.')
                );
              }
            })();
          },
        },
      ]
    );
  };

  const handleStartStudy = () => {
    if (!deck || cards.length === 0) {
      return;
    }
    router.push(getStudyDeckRoute(deck.id));
  };

  const handleStartQuiz = () => {
    if (!deck || cards.length === 0) {
      return;
    }
    router.push(getQuizDeckRoute(deck.id));
  };

  const handleBackToDecks = () => {
    router.replace(ROUTES.FLASHCARDS);
  };

  return (
    <>
      <Stack.Screen options={{ title: deck?.title ?? 'Deck' }} />

      {dbState.status === 'initializing' || (dbState.status === 'ready' && loading) ? (
        <ScreenContainer contentStyle={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Loading deck flashcards...
          </Text>
        </ScreenContainer>
      ) : dbState.status === 'error' ? (
        <ScreenContainer contentStyle={styles.centered}>
          <EmptyState
            title="Database unavailable"
            message={dbState.errorMessage}
            actionLabel="Retry"
            onAction={retryDatabase}
          />
        </ScreenContainer>
      ) : notFound ? (
        <ScreenContainer contentStyle={styles.centered}>
          <EmptyState
            title="Deck not found"
            message="This deck may have been deleted or the link is invalid."
            actionLabel="Back to Decks"
            onAction={handleBackToDecks}
          />
        </ScreenContainer>
      ) : (
        <ScreenContainer>
          {deck ? (
            <View style={styles.header}>
              <StatusBadge label={formatCardCount(cards.length)} />
              <Text style={[Typography.title, { color: colors.text }]}>{deck.title}</Text>
              {deck.description.length > 0 ? (
                <Text style={[Typography.body, { color: colors.textSecondary }]}>
                  {deck.description}
                </Text>
              ) : null}

              <View style={styles.headerActionsColumn}>
                {cards.length > 0 ? (
                  <View style={styles.headerActions}>
                    <PrimaryButton
                      label="Study Deck"
                      style={styles.primaryAction}
                      onPress={handleStartStudy}
                    />
                    <PrimaryButton
                      label="Start Quiz"
                      variant="secondary"
                      style={styles.primaryAction}
                      onPress={handleStartQuiz}
                    />
                  </View>
                ) : null}
                <View style={styles.headerActions}>
                  <PrimaryButton
                    label="+ Add Flashcard"
                    variant={cards.length > 0 ? 'secondary' : 'primary'}
                    style={styles.primaryAction}
                    onPress={handleOpenCreateModal}
                  />
                  {cards.length > 0 ? (
                    <PrimaryButton
                      label="Clear Deck"
                      variant="secondary"
                      compact
                      onPress={handleConfirmDeleteAllCards}
                    />
                  ) : null}
                </View>
              </View>
            </View>
          ) : null}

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
                  void loadDeckAndCards();
                }}
              />
            </SurfaceCard>
          ) : null}

          {cards.length === 0 && !errorMessage ? (
            <EmptyState
              title="No flashcards in this deck"
              message="Add your first question and answer pair to build this study deck."
              actionLabel="Add First Flashcard"
              onAction={handleOpenCreateModal}
            />
          ) : (
            <View style={styles.list}>
              {cards.map((card) => (
                <FlashcardItemCard
                  key={card.id}
                  card={card}
                  onEdit={handleOpenEditModal}
                  onDelete={handleConfirmDeleteCard}
                />
              ))}
            </View>
          )}

          <FlashcardFormModal
            visible={formVisible}
            editingCard={editingCard}
            onClose={() => setFormVisible(false)}
            onSubmit={handleSubmitCard}
          />
        </ScreenContainer>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  header: {
    gap: Spacing.md,
  },
  headerActionsColumn: {
    gap: Spacing.sm,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  primaryAction: {
    flex: 1,
  },
  list: {
    gap: Spacing.md,
  },
});
