import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { Flashcard, FlashcardDifficulty } from '@/types';

import type { StudyCardSide } from '../services/studySession';

export interface StudyFlashcardProps {
  readonly card: Flashcard;
  readonly side: StudyCardSide;
}

const DIFFICULTY_LABELS: Record<FlashcardDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export function StudyFlashcard({ card, side }: StudyFlashcardProps) {
  const { colors } = useTheme();
  const isAnswer = side === 'answer';

  const difficultyColors = (() => {
    switch (card.difficulty) {
      case 'easy':
        return { bg: colors.successSoft, text: colors.successSoftText };
      case 'hard':
        return { bg: colors.dangerSoft, text: colors.dangerSoftText };
      case 'medium':
      default:
        return { bg: colors.warningSoft, text: colors.warningSoftText };
    }
  })();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isAnswer ? colors.primarySoft : colors.surface,
          borderColor: isAnswer ? colors.primary : colors.border,
        },
      ]}
      accessibilityLabel={
        isAnswer ? `Answer: ${card.answer}` : `Question: ${card.question}`
      }>
      <View style={styles.headerRow}>
        <Text
          style={[
            Typography.label,
            { color: isAnswer ? colors.primarySoftText : colors.textMuted },
          ]}>
          {isAnswer ? 'ANSWER' : 'QUESTION'}
        </Text>
        <View style={[styles.difficultyBadge, { backgroundColor: difficultyColors.bg }]}>
          <Text style={[Typography.label, { color: difficultyColors.text }]}>
            {DIFFICULTY_LABELS[card.difficulty].toUpperCase()}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={styles.bodyContent}
        nestedScrollEnabled
        showsVerticalScrollIndicator>
        <Text style={[styles.cardText, { color: colors.text }]}>
          {isAnswer ? card.answer : card.question}
        </Text>
      </ScrollView>

      {!isAnswer && card.hint ? (
        <View style={[styles.hintBox, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>
            Hint: {card.hint}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 280,
    maxHeight: 420,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  difficultyBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  bodyScroll: {
    flexGrow: 1,
  },
  bodyContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.md,
  },
  cardText: {
    fontSize: 22,
    lineHeight: 32,
    fontWeight: '600',
    textAlign: 'center',
  },
  hintBox: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
