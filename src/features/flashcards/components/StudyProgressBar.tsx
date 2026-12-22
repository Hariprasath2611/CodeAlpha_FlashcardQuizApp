import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import type { StudyProgress } from '../services/studySession';

export interface StudyProgressBarProps {
  readonly progress: StudyProgress;
}

export function StudyProgressBar({ progress }: StudyProgressBarProps) {
  const { colors } = useTheme();
  const clampedPercent = Math.min(Math.max(progress.percentage, 0), 100);

  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={`Card ${progress.currentPosition} of ${progress.totalCards}`}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: clampedPercent,
      }}>
      <View style={styles.labelRow}>
        <Text style={[Typography.bodyStrong, { color: colors.text }]}>
          Card {progress.currentPosition} of {progress.totalCards}
        </Text>
        <Text style={[Typography.caption, styles.percentText, { color: colors.textMuted }]}>
          {clampedPercent}%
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
  percentText: {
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
