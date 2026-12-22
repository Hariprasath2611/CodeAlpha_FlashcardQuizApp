import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, StatusBadge, SurfaceCard } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import { getDifficultyFilterLabel } from '../services/quizQuestionGenerator';
import type { QuizDifficultyFilter, QuizScoreSummary } from '../services/quizSession';

export interface QuizResultCardProps {
  readonly deckTitle: string;
  readonly difficultyFilter: QuizDifficultyFilter;
  readonly score: QuizScoreSummary;
  readonly onRestart: () => void;
  readonly onBackToDeck: () => void;
}

interface StatTileProps {
  readonly label: string;
  readonly value: string;
  readonly valueColor: string;
  readonly backgroundColor: string;
}

function StatTile({ label, value, valueColor, backgroundColor }: StatTileProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.statTile, { backgroundColor }]}>
      <Text style={[styles.statValue, { color: valueColor }]}>{value}</Text>
      <Text style={[Typography.caption, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

function getSummaryMessage(percentage: number): string {
  if (percentage >= 90) {
    return 'Excellent recall across this deck.';
  }
  if (percentage >= 70) {
    return 'Strong progress. A quick review will lock in the rest.';
  }
  if (percentage >= 50) {
    return 'Solid start. Try reviewing the deck before another attempt.';
  }
  return 'Keep practicing with Study Mode and try again when ready.';
}

export function QuizResultCard({
  deckTitle,
  difficultyFilter,
  score,
  onRestart,
  onBackToDeck,
}: QuizResultCardProps) {
  const { colors } = useTheme();

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.header}>
        <StatusBadge label={`Quiz Complete · ${getDifficultyFilterLabel(difficultyFilter)}`} />
        <Text style={[styles.percentage, { color: colors.primary }]}>
          {score.percentage}%
        </Text>
        <Text style={[Typography.subtitle, styles.centered, { color: colors.text }]}>
          Final Score: {score.score} / {score.totalQuestions}
        </Text>
        <Text style={[Typography.body, styles.centered, { color: colors.textSecondary }]}>
          {deckTitle} — {getSummaryMessage(score.percentage)}
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <StatTile
          label="Total Questions"
          value={String(score.totalQuestions)}
          valueColor={colors.text}
          backgroundColor={colors.surfaceMuted}
        />
        <StatTile
          label="Score"
          value={`${score.percentage}%`}
          valueColor={colors.primary}
          backgroundColor={colors.primarySoft}
        />
        <StatTile
          label="Correct"
          value={String(score.correctCount)}
          valueColor={colors.successSoftText}
          backgroundColor={colors.successSoft}
        />
        <StatTile
          label="Incorrect"
          value={String(score.incorrectCount)}
          valueColor={colors.dangerSoftText}
          backgroundColor={colors.dangerSoft}
        />
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Restart Quiz" onPress={onRestart} />
        <PrimaryButton
          label="Return to Deck"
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
    gap: Spacing.sm,
  },
  percentage: {
    fontSize: 48,
    lineHeight: 54,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  centered: {
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statTile: {
    flexBasis: '46%',
    minWidth: 120,
    flexGrow: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  actions: {
    gap: Spacing.sm,
  },
});
