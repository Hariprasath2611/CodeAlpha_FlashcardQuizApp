import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

export type QuizOptionVisualState =
  | 'idle'
  | 'selected'
  | 'correct'
  | 'incorrect'
  | 'disabled';

export interface QuizOptionButtonProps {
  readonly labelLetter: string;
  readonly text: string;
  readonly visualState: QuizOptionVisualState;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly onPress: () => void;
}

export function QuizOptionButton({
  labelLetter,
  text,
  visualState,
  selected,
  disabled,
  onPress,
}: QuizOptionButtonProps) {
  const { colors } = useTheme();

  const palette = (() => {
    switch (visualState) {
      case 'selected':
        return {
          backgroundColor: colors.primarySoft,
          borderColor: colors.primary,
          badgeBg: colors.primary,
          badgeText: colors.primaryText,
          textColor: colors.text,
        };
      case 'correct':
        return {
          backgroundColor: colors.successSoft,
          borderColor: colors.successSoftText,
          badgeBg: colors.successSoftText,
          badgeText: '#FFFFFF',
          textColor: colors.text,
        };
      case 'incorrect':
        return {
          backgroundColor: colors.dangerSoft,
          borderColor: colors.danger,
          badgeBg: colors.danger,
          badgeText: '#FFFFFF',
          textColor: colors.text,
        };
      case 'disabled':
        return {
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
          badgeBg: colors.border,
          badgeText: colors.textMuted,
          textColor: colors.textMuted,
        };
      case 'idle':
      default:
        return {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          badgeBg: colors.surfaceMuted,
          badgeText: colors.textSecondary,
          textColor: colors.text,
        };
    }
  })();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`Option ${labelLetter}: ${text}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
          opacity: pressed && !disabled ? 0.8 : 1,
        },
      ]}>
      <View style={[styles.letterBadge, { backgroundColor: palette.badgeBg }]}>
        <Text style={[Typography.label, { color: palette.badgeText }]}>
          {labelLetter}
        </Text>
      </View>
      <Text style={[Typography.body, styles.optionText, { color: palette.textColor }]}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  letterBadge: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
  },
});
