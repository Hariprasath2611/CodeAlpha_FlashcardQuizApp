import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import {
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  StatusBadge,
  SurfaceCard,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useAppDatabase, useTheme } from '@/hooks';
import { ROUTES, getDeckRoute, getQuizDeckRoute, getStudyDeckRoute } from '@/navigation';
import type { CreateDeckInput, FlashcardDeck } from '@/types';

import { DeckCard } from '../components/DeckCard';
import { DeckFormModal } from '../components/DeckFormModal';
import { FlashcardModuleStatus } from '../components/FlashcardModuleStatus';
import { toUserErrorMessage } from '../services/errorMessages';
import { flashcardService } from '../services/flashcardService';
import { getFlashcardPersistenceServices } from '../services/persistence';

export function FlashcardsHomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { state: dbState, retry: retryDatabase } = useAppDatabase();

  const [decks, setDecks] = useState<readonly FlashcardDeck[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingDeck, setEditingDeck] = useState<FlashcardDeck | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const hasLoadedOnceRef = useRef(false);
  const isDeletingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadDecks = useCallback(async (showSpinner = false) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (showSpinner || !hasLoadedOnceRef.current) {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const services = await getFlashcardPersistenceServices();
      const loadedDecks = await services.deckService.getAllDecks();
      if (mountedRef.current && requestId === requestIdRef.current) {
        setDecks(loadedDecks);
        hasLoadedOnceRef.current = true;
      }
    } catch (error: unknown) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setErrorMessage(toUserErrorMessage(error, 'Failed to load decks.'));
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (dbState.status === 'ready') {
        void loadDecks(false);
      }
    }, [dbState.status, loadDecks])
  );

  const handleOpenCreateModal = () => {
    setEditingDeck(null);
    setFormVisible(true);
  };

  const handleOpenEditModal = (deck: FlashcardDeck) => {
    setEditingDeck(deck);
    setFormVisible(true);
  };

  const handleSubmitDeck = async (input: CreateDeckInput) => {
    const services = await getFlashcardPersistenceServices();
    if (editingDeck) {
      await services.deckService.updateDeck(editingDeck.id, input);
    } else {
      await services.deckService.createDeck(input);
    }
    await loadDecks(false);
  };

  const handleConfirmDeleteDeck = (deck: FlashcardDeck) => {
    if (isDeletingRef.current) {
      return;
    }

    const cardNotice =
      deck.cardCount === 0
        ? 'This deck is currently empty.'
        : deck.cardCount === 1
          ? 'This will also permanently delete its 1 flashcard.'
          : `This will also permanently delete all ${deck.cardCount} flashcards in this deck.`;

    Alert.alert('Delete deck?', `Delete "${deck.title}"? ${cardNotice}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (isDeletingRef.current) {
            return;
          }
          isDeletingRef.current = true;
          void (async () => {
            try {
              const services = await getFlashcardPersistenceServices();
              await services.deckService.deleteDeck(deck.id);
              await loadDecks(false);
            } catch (error: unknown) {
              Alert.alert('Delete failed', toUserErrorMessage(error, 'Could not delete deck.'));
            } finally {
              isDeletingRef.current = false;
            }
          })();
        },
      },
    ]);
  };

  const handleOpenDeck = (deck: FlashcardDeck) => {
    router.push(getDeckRoute(deck.id));
  };

  const handleStudyDeck = (deck: FlashcardDeck) => {
    router.push(getStudyDeckRoute(deck.id));
  };

  const handleQuizDeck = (deck: FlashcardDeck) => {
    router.push(getQuizDeckRoute(deck.id));
  };

  const handleOpenQuizSetup = () => {
    router.push(ROUTES.QUIZ_SETUP);
  };

  const moduleInfo = flashcardService.getModuleInfo();

  if (dbState.status === 'initializing') {
    return (
      <ScreenContainer contentStyle={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Initializing SQLite database...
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

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StatusBadge label="Deck Management" />
        <Text style={[Typography.title, { color: colors.text }]}>Your Decks</Text>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Create, organize, and manage persistent flashcard decks stored on your device.
        </Text>
        <PrimaryButton label="+ New Deck" onPress={handleOpenCreateModal} />
        {decks.some((deck) => deck.cardCount > 0) ? (
          <PrimaryButton
            label="Start Quiz"
            variant="secondary"
            onPress={handleOpenQuizSetup}
          />
        ) : null}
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
              void loadDecks(true);
            }}
          />
        </SurfaceCard>
      ) : null}

      {loading ? (
        <View style={styles.loadingBlock}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            Loading decks...
          </Text>
        </View>
      ) : decks.length === 0 ? (
        <EmptyState
          title="No decks yet"
          message="Create your first flashcard deck to start adding questions and answers."
          actionLabel="Create First Deck"
          onAction={handleOpenCreateModal}
        />
      ) : (
        <View style={styles.list}>
          {decks.map((deck) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              onOpen={handleOpenDeck}
              onStudy={handleStudyDeck}
              onQuiz={handleQuizDeck}
              onEdit={handleOpenEditModal}
              onDelete={handleConfirmDeleteDeck}
            />
          ))}
        </View>
      )}

      <FlashcardModuleStatus info={moduleInfo} />

      <DeckFormModal
        visible={formVisible}
        editingDeck={editingDeck}
        onClose={() => setFormVisible(false)}
        onSubmit={handleSubmitDeck}
      />
    </ScreenContainer>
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
  loadingBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
    borderRadius: Radius.lg,
  },
  list: {
    gap: Spacing.md,
  },
});
