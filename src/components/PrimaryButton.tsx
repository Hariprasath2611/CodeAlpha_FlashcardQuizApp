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

export interface PrimaryButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  readonly label: string;
  readonly style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  label,
  style,
  accessibilityRole = 'button',
  accessibilityLabel,
  disabled,
  ...rest
}: PrimaryButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          opacity: disabled ? 0.55 : 1,
        },
        style,
      ]}
      {...rest}>
      <Text style={[Typography.bodyStrong, { color: colors.primaryText }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.xl,
  },
});
