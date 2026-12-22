import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, ScreenContainer, StatusBadge, SurfaceCard } from '@/components';
import { APP_CONFIG, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import { ROUTES } from '@/navigation';

interface ArchitectureItem {
  readonly layer: string;
  readonly summary: string;
}

const ARCHITECTURE_ITEMS: readonly ArchitectureItem[] = [
  {
    layer: 'Quiz Mode & Scoring',
    summary: 'Multiple-choice quizzes with difficulty filters, feedback, and final score results.',
  },
  {
    layer: 'Interactive Study Mode',
    summary: 'Flip cards with Show/Hide Answer, navigate decks, and track session progress.',
  },
  {
    layer: 'Deck & Card CRUD',
    summary: 'Create, edit, and delete flashcard decks and study cards with SQLite persistence.',
  },
];

export default function HomeScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} contentStyle={styles.container}>
      <View style={styles.hero}>
        <StatusBadge label={APP_CONFIG.subtitle} />

        <Text style={[Typography.title, styles.title, { color: colors.text }]}>
          {APP_CONFIG.name}
        </Text>

        <Text style={[Typography.body, styles.description, { color: colors.textSecondary }]}>
          A structured mobile study app built for creating flashcard decks, reviewing
          concepts through active recall, and tracking quiz progress.
        </Text>
      </View>

      <SurfaceCard>
        <Text style={[Typography.subtitle, { color: colors.text }]}>
          Current Capabilities
        </Text>
        <View style={styles.architectureList}>
          {ARCHITECTURE_ITEMS.map((item, index) => (
            <View
              key={item.layer}
              style={[
                styles.architectureItem,
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                  paddingTop: Spacing.md,
                },
              ]}>
              <Text style={[Typography.bodyStrong, { color: colors.text }]}>
                {item.layer}
              </Text>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                {item.summary}
              </Text>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <View style={styles.footer}>
        <Link href={ROUTES.FLASHCARDS} asChild>
          <PrimaryButton
            label="Manage Flashcard Decks"
            accessibilityLabel="Manage flashcard decks"
          />
        </Link>

        <Text style={[Typography.caption, styles.versionText, { color: colors.textMuted }]}>
          {APP_CONFIG.projectName} · v{APP_CONFIG.version}
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
    paddingTop: Spacing.xxl,
  },
  hero: {
    gap: Spacing.md,
    paddingTop: Spacing.xl,
  },
  title: {
    marginTop: Spacing.xs,
  },
  description: {
    maxWidth: 460,
  },
  architectureList: {
    gap: Spacing.md,
  },
  architectureItem: {
    gap: Spacing.xs,
  },
  footer: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  versionText: {
    textAlign: 'center',
  },
});
