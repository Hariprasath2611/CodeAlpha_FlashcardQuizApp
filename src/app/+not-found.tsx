import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, ScreenContainer, StatusBadge } from '@/components';
import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import { ROUTES } from '@/navigation';

export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer contentStyle={styles.container}>
      <View style={styles.content}>
        <StatusBadge label="404" />
        <Text style={[Typography.title, { color: colors.text }]}>Screen not found</Text>
        <Text style={[Typography.body, styles.message, { color: colors.textSecondary }]}>
          This route does not exist in Flashcard Quiz. Return to the home screen to continue.
        </Text>
      </View>

      <Link href={ROUTES.HOME} asChild>
        <PrimaryButton label="Back to Home" />
      </Link>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  content: {
    gap: Spacing.md,
  },
  message: {
    maxWidth: 420,
  },
});
