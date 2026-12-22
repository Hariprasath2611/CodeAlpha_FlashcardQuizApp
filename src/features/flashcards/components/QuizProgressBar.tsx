import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import type { QuizProgress, QuizScoreSummary } from '../services/quizSession';

export interface QuizProgressBarProps {
  readonly progress: QuizProgress;
  readonly score: QuizScoreSummary;
}

export function QuizProgressBar({ progress, score }: QuizProgressBarProps) {
  const { colors } = useTheme();
  const clampedPercent = Math.min(Math.max(progress.percentage, 0), 100);

  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={`Question ${progress.currentPosition} of ${progress.totalQuestions}, score ${score.correctCount} of ${score.answeredCount}`}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: clampedPercent,
      }}>
      <View style={styles.labelRow}>
        <Text style={[Typography.bodyStrong, { color: colors.text }]}>
          Question {progress.currentPosition} of {progress.totalQuestions}
        </Text>
        <Text style={[Typography.caption, styles.scoreText, { color: colors.primary }]}>
          Score: {score.correctCount}/{score.answeredCount}
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${clampedPercent}%`,
              backgroundColor: colors.primary,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  scoreText: {
    fontWeight: '600',
  },
  track: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});
