import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SurfaceCard } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { Flashcard, FlashcardDifficulty } from '@/types';

export interface FlashcardItemCardProps {
  readonly card: Flashcard;
  readonly onEdit: (card: Flashcard) => void;
  readonly onDelete: (card: Flashcard) => void;
}

const DIFFICULTY_LABELS: Record<FlashcardDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export function FlashcardItemCard({ card, onEdit, onDelete }: FlashcardItemCardProps) {
  const { colors } = useTheme();

  const badgeColors = (() => {
    switch (card.difficulty) {
      case 'easy':
        return { bg: colors.successSoft, text: colors.successSoftText };
      case 'hard':
        return { bg: colors.dangerSoft, text: colors.dangerSoftText };
      case 'medium':
      default:
        return { bg: colors.warningSoft, text: colors.warningSoftText };
    }
  })();

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[Typography.label, { color: colors.textMuted }]}>QUESTION</Text>
        <View style={[styles.difficultyBadge, { backgroundColor: badgeColors.bg }]}>
          <Text style={[Typography.label, { color: badgeColors.text }]}>
            {DIFFICULTY_LABELS[card.difficulty].toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[Typography.bodyStrong, styles.wrappingText, { color: colors.text }]}>
        {card.question}
      </Text>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.section}>
        <Text style={[Typography.label, { color: colors.textMuted }]}>ANSWER</Text>
        <Text style={[Typography.body, styles.wrappingText, { color: colors.textSecondary }]}>
          {card.answer}
        </Text>
      </View>

      {card.hint ? (
        <View style={[styles.hintBox, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[Typography.caption, styles.wrappingText, { color: colors.textMuted }]}>
            Hint: {card.hint}
          </Text>
        </View>
      ) : null}

      <View style={[styles.actions, { borderTopColor: colors.border }]}>
        <PrimaryButton
          label="Edit"
          accessibilityLabel={`Edit flashcard ${card.question}`}
          variant="secondary"
          compact
          style={styles.actionButton}
          onPress={() => onEdit(card)}
        />
        <PrimaryButton
          label="Delete"
          accessibilityLabel={`Delete flashcard ${card.question}`}
          variant="danger"
          compact
          style={styles.actionButton}
          onPress={() => onDelete(card)}
        />
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  difficultyBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.xs,
  },
  section: {
    gap: Spacing.xs,
  },
  wrappingText: {
    flexShrink: 1,
  },
  hintBox: {
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    marginTop: Spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionButton: {
    flex: 1,
  },
});
