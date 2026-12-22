import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, StatusBadge, SurfaceCard } from '@/components';
import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { FlashcardDeck } from '@/types';

export interface DeckCardProps {
  readonly deck: FlashcardDeck;
  readonly onOpen: (deck: FlashcardDeck) => void;
  readonly onStudy: (deck: FlashcardDeck) => void;
  readonly onQuiz: (deck: FlashcardDeck) => void;
  readonly onEdit: (deck: FlashcardDeck) => void;
  readonly onDelete: (deck: FlashcardDeck) => void;
}

function formatCardCount(count: number): string {
  return count === 1 ? '1 card' : `${count} cards`;
}

export function DeckCard({
  deck,
  onOpen,
  onStudy,
  onQuiz,
  onEdit,
  onDelete,
}: DeckCardProps) {
  const { colors } = useTheme();

  return (
    <SurfaceCard style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open deck ${deck.title}`}
        onPress={() => onOpen(deck)}
        style={({ pressed }) => [styles.body, { opacity: pressed ? 0.72 : 1 }]}>
        <View style={styles.topRow}>
          <Text
            style={[Typography.subtitle, styles.title, { color: colors.text }]}
            numberOfLines={2}>
            {deck.title}
          </Text>
          <StatusBadge label={formatCardCount(deck.cardCount)} />
        </View>
        {deck.description.length > 0 ? (
          <Text
            style={[Typography.body, { color: colors.textSecondary }]}
            numberOfLines={3}>
            {deck.description}
          </Text>
        ) : (
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            No description added
          </Text>
        )}
      </Pressable>

      {deck.cardCount > 0 ? (
        <View style={styles.studyActions}>
          <PrimaryButton
            label="Study Deck"
            compact
            style={styles.actionButton}
            onPress={() => onStudy(deck)}
          />
          <PrimaryButton
            label="Start Quiz"
            variant="secondary"
            compact
            style={styles.actionButton}
            onPress={() => onQuiz(deck)}
          />
        </View>
      ) : null}

      <View style={[styles.actions, { borderTopColor: colors.border }]}>
        <PrimaryButton
          label="Open"
          variant={deck.cardCount > 0 ? 'secondary' : 'primary'}
          compact
          style={styles.actionButton}
          onPress={() => onOpen(deck)}
        />
        <PrimaryButton
          label="Edit"
          variant="secondary"
          compact
          style={styles.actionButton}
          onPress={() => onEdit(deck)}
        />
        <PrimaryButton
          label="Delete"
          variant="danger"
          compact
          style={styles.actionButton}
          onPress={() => onDelete(deck)}
        />
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  body: {
    gap: Spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  title: {
    flex: 1,
  },
  studyActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionButton: {
    flex: 1,
  },
});
