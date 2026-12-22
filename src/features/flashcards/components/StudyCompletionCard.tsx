import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, StatusBadge, SurfaceCard } from '@/components';
import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

export interface StudyCompletionCardProps {
  readonly deckTitle: string;
  readonly totalCards: number;
  readonly onStudyAgain: () => void;
  readonly onBackToDeck: () => void;
}

export function StudyCompletionCard({
  deckTitle,
  totalCards,
  onStudyAgain,
  onBackToDeck,
}: StudyCompletionCardProps) {
  const { colors } = useTheme();
  const cardLabel = totalCards === 1 ? '1 flashcard' : `${totalCards} flashcards`;

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.header}>
        <StatusBadge label="Session Complete" />
        <Text style={[Typography.title, styles.title, { color: colors.text }]}>
          Nice work!
        </Text>
        <Text style={[Typography.body, styles.message, { color: colors.textSecondary }]}>
          You finished reviewing all {cardLabel} in &ldquo;{deckTitle}&rdquo;.
        </Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Study Again" onPress={onStudyAgain} />
        <PrimaryButton
          label="Back to Deck"
          variant="secondary"
          onPress={onBackToDeck}
        />
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.sm,
  },
});
