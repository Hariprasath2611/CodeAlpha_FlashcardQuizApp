import type { ErrorBoundaryProps } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import { PrimaryButton } from './PrimaryButton';
import { ScreenContainer } from './ScreenContainer';
import { StatusBadge } from './StatusBadge';
import { SurfaceCard } from './SurfaceCard';

export function RouteErrorFallback({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} contentStyle={styles.container}>
      <View style={styles.header}>
        <StatusBadge label="Unexpected Error" />
        <Text style={[Typography.title, { color: colors.text }]}>Something went wrong</Text>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          The screen encountered an unexpected problem. You can try loading it again.
        </Text>
      </View>

      <SurfaceCard>
        <Text style={[Typography.caption, { color: colors.textMuted }]}>Error details</Text>
        <Text style={[Typography.body, { color: colors.text }]}>
          {error.message || 'Unknown error'}
        </Text>
      </SurfaceCard>

      <PrimaryButton label="Try Again" onPress={retry} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.md,
  },
});
