import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer, SurfaceCard } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import { FlashcardModuleStatus } from '../components/FlashcardModuleStatus';
import { flashcardService } from '../services/flashcardService';

const UPCOMING_MILESTONES: readonly string[] = [
  'Connect SQLite repository implementation via expo-sqlite',
  'Deck creation, editing, and card CRUD management',
  'Interactive card flip animation and self-graded quiz sessions',
  'Study session history and progress tracking',
];

export function FlashcardsHomeScreen() {
  const { colors } = useTheme();
  const moduleInfo = flashcardService.getModuleInfo();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <Text style={[Typography.label, { color: colors.primarySoftText }]}>
            FEATURE ENTRY POINT
          </Text>
        </View>
        <Text style={[Typography.title, { color: colors.text }]}>{moduleInfo.title}</Text>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          This route anchors the flashcards feature. Domain types, service abstractions,
          and database schema definitions are ready for the next development milestones.
        </Text>
      </View>

      <FlashcardModuleStatus info={moduleInfo} />

      <SurfaceCard>
        <Text style={[Typography.subtitle, { color: colors.text }]}>Next Milestones</Text>
        <View style={styles.list}>
          {UPCOMING_MILESTONES.map((item) => (
            <View key={item} style={styles.listItem}>
              <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
              <Text style={[Typography.body, styles.listText, { color: colors.textSecondary }]}>
                {item}
              </Text>
            </View>
          ))}
        </View>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.md,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  list: {
    gap: Spacing.md,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: Radius.full,
    marginTop: 8,
  },
  listText: {
    flex: 1,
  },
});
