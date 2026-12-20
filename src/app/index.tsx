import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer, SurfaceCard } from '@/components';
import { APP_CONFIG, Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import { ROUTES } from '@/navigation';

interface ArchitectureItem {
  readonly layer: string;
  readonly summary: string;
}

const ARCHITECTURE_ITEMS: readonly ArchitectureItem[] = [
  {
    layer: 'UI & Routing',
    summary: 'Expo Router stack navigation with light and dark theme tokens.',
  },
  {
    layer: 'Feature Logic',
    summary: 'Dedicated flashcards module with typed service abstractions.',
  },
  {
    layer: 'Data Layer',
    summary: 'SQLite-ready schema, migrations, and repository interface.',
  },
];

export default function HomeScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} contentStyle={styles.container}>
      <View style={styles.hero}>
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <Text style={[Typography.label, { color: colors.primarySoftText }]}>
            {APP_CONFIG.subtitle.toUpperCase()}
          </Text>
        </View>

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
          Foundation Overview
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Flashcards module"
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: pressed ? colors.primaryPressed : colors.primary,
              },
            ]}>
            <Text style={[Typography.bodyStrong, { color: colors.primaryText }]}>
              Open Flashcards Module
            </Text>
          </Pressable>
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
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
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
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.xl,
  },
  versionText: {
    textAlign: 'center',
  },
});
