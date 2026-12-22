import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import type { QuizAnswerRecord } from '../services/quizSession';

export interface QuizFeedbackCardProps {
  readonly submission: QuizAnswerRecord;
}

export function QuizFeedbackCard({ submission }: QuizFeedbackCardProps) {
  const { colors } = useTheme();
  const isCorrect = submission.isCorrect;

  return (
    <SurfaceCard
      style={[
        styles.card,
        {
          backgroundColor: isCorrect ? colors.successSoft : colors.dangerSoft,
          borderColor: isCorrect ? colors.successSoftText : colors.danger,
        },
      ]}>
      <View accessibilityLiveRegion="polite" style={styles.content}>
        <Text
          style={[
            Typography.subtitle,
            { color: isCorrect ? colors.successSoftText : colors.dangerSoftText },
          ]}>
          {isCorrect ? 'Correct!' : 'Incorrect'}
        </Text>

        <Text style={[Typography.body, { color: colors.text }]}>
          {isCorrect ? 'Your answer matches: ' : 'Correct answer: '}
          <Text style={Typography.bodyStrong}>{submission.correctAnswer}</Text>
        </Text>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  content: {
    gap: Spacing.xs,
  },
});
