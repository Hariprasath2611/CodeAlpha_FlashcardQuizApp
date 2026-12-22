import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { FlashcardDifficulty } from '@/types';

import type { QuizQuestion } from '../services/quizSession';

export interface QuizQuestionCardProps {
  readonly question: QuizQuestion;
}

const DIFFICULTY_LABELS: Record<FlashcardDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export function QuizQuestionCard({ question }: QuizQuestionCardProps) {
  const { colors } = useTheme();

  const difficultyColors = (() => {
    switch (question.difficulty) {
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
        <View style={[styles.difficultyBadge, { backgroundColor: difficultyColors.bg }]}>
          <Text style={[Typography.label, { color: difficultyColors.text }]}>
            {DIFFICULTY_LABELS[question.difficulty].toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.questionText, { color: colors.text }]}>{question.question}</Text>

      {question.hint ? (
        <View style={[styles.hintBox, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>
            Hint: {question.hint}
          </Text>
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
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
  questionText: {
    fontSize: 20,
    lineHeight: 29,
    fontWeight: '600',
    flexShrink: 1,
  },
  hintBox: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
