import {
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface PrimaryButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  readonly label: string;
  readonly variant?: ButtonVariant;
  readonly compact?: boolean;
  readonly style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  label,
  variant = 'primary',
  compact = false,
  style,
  accessibilityRole = 'button',
  accessibilityLabel,
  disabled,
  ...rest
}: PrimaryButtonProps) {
  const { colors } = useTheme();

  const resolveColors = (pressed: boolean) => {
    switch (variant) {
      case 'secondary':
        return {
          backgroundColor: pressed ? colors.border : colors.surfaceMuted,
          textColor: colors.text,
          borderColor: colors.border,
          borderWidth: 1,
        };
      case 'danger':
        return {
          backgroundColor: pressed ? colors.dangerPressed : colors.danger,
          textColor: '#FFFFFF',
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'primary':
      default:
        return {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          textColor: colors.primaryText,
          borderColor: 'transparent',
          borderWidth: 0,
        };
    }
  };

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      style={({ pressed }) => {
        const themeColors = resolveColors(pressed);
        return [
          compact ? styles.compactButton : styles.button,
          {
            backgroundColor: themeColors.backgroundColor,
            borderColor: themeColors.borderColor,
            borderWidth: themeColors.borderWidth,
            opacity: disabled ? 0.55 : 1,
          },
          style,
        ];
      }}
      {...rest}>
      <Text
        style={[
          compact ? Typography.caption : Typography.bodyStrong,
          compact && styles.compactLabel,
          { color: resolveColors(false).textColor },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.xl,
  },
  compactButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
  },
  compactLabel: {
    fontWeight: '600',
  },
});
