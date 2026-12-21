import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import { PrimaryButton } from './PrimaryButton';
import { SurfaceCard } from './SurfaceCard';

export interface EmptyStateProps {
  readonly title: string;
  readonly message: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.copy}>
        <Text style={[Typography.subtitle, styles.centered, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[Typography.body, styles.centered, { color: colors.textSecondary }]}>
          {message}
        </Text>
      </View>
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} />
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'stretch',
    paddingVertical: Spacing.xl,
    gap: Spacing.lg,
  },
  copy: {
    gap: Spacing.xs,
  },
  centered: {
    textAlign: 'center',
  },
});
