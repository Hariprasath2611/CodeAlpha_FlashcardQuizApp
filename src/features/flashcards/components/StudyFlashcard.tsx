import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { Flashcard, FlashcardDifficulty } from '@/types';

import type { StudyCardSide } from '../services/studySession';

export interface StudyFlashcardProps {
  readonly card: Flashcard;
  readonly side: StudyCardSide;
  readonly onFlip?: () => void;
}

const FLIP_DURATION_MS = 280;

const DIFFICULTY_LABELS: Record<FlashcardDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export function StudyFlashcard({ card, side, onFlip }: StudyFlashcardProps) {
  const { colors } = useTheme();
  const isAnswer = side === 'answer';

  const flipProgress = useRef(new Animated.Value(isAnswer ? 1 : 0)).current;
  const previousCardIdRef = useRef(card.id);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => {
        // Ignore platform query errors and keep default animation behavior.
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotion(enabled);
      }
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const targetValue = isAnswer ? 1 : 0;

    if (previousCardIdRef.current !== card.id) {
      previousCardIdRef.current = card.id;
      flipProgress.stopAnimation();
      flipProgress.setValue(targetValue);
      return;
    }

    if (reduceMotion) {
      flipProgress.stopAnimation();
      flipProgress.setValue(targetValue);
      return;
    }

    const animation = Animated.timing(flipProgress, {
      toValue: targetValue,
      duration: FLIP_DURATION_MS,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });
    animation.start();

    return () => {
      animation.stop();
    };
  }, [card.id, flipProgress, isAnswer, reduceMotion]);

  const frontAnimatedStyle = {
    opacity: flipProgress.interpolate({
      inputRange: [0, 0.49, 0.5, 1],
      outputRange: [1, 1, 0, 0],
    }),
    transform: [
      { perspective: 1000 },
      {
        rotateY: flipProgress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '180deg'],
        }),
      },
    ],
  };

  const backAnimatedStyle = {
    opacity: flipProgress.interpolate({
      inputRange: [0, 0.5, 0.51, 1],
      outputRange: [0, 0, 1, 1],
    }),
    transform: [
      { perspective: 1000 },
      {
        rotateY: flipProgress.interpolate({
          inputRange: [0, 1],
          outputRange: ['180deg', '360deg'],
        }),
      },
    ],
  };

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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        isAnswer
          ? `Answer side: ${card.answer}.`
          : `Question side: ${card.question}.`
      }
      accessibilityHint={
        isAnswer ? 'Tap to hide answer and return to question.' : 'Tap to reveal the answer.'
      }
      onPress={onFlip}
      style={styles.container}>
      <Animated.View
        pointerEvents={isAnswer ? 'none' : 'auto'}
        style={[
          styles.face,
          frontAnimatedStyle,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}>
        <View style={styles.headerRow}>
          <Text style={[Typography.label, { color: colors.textMuted }]}>QUESTION</Text>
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
          <Text style={[styles.cardText, { color: colors.text }]}>{card.question}</Text>
        </ScrollView>

        {card.hint ? (
          <View style={[styles.hintBox, { backgroundColor: colors.surfaceMuted }]}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Hint: {card.hint}
            </Text>
          </View>
        ) : null}

        <Text style={[Typography.caption, styles.flipHint, { color: colors.textMuted }]}>
          Tap card to reveal answer
        </Text>
      </Animated.View>

      <Animated.View
        pointerEvents={isAnswer ? 'auto' : 'none'}
        style={[
          styles.face,
          styles.backFace,
          backAnimatedStyle,
          {
            backgroundColor: colors.primarySoft,
            borderColor: colors.primary,
          },
        ]}>
        <View style={styles.headerRow}>
          <Text style={[Typography.label, { color: colors.primarySoftText }]}>ANSWER</Text>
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
          <Text style={[styles.cardText, { color: colors.text }]}>{card.answer}</Text>
        </ScrollView>

        <Text style={[Typography.caption, styles.flipHint, { color: colors.primarySoftText }]}>
          Tap card to return to question
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 300,
    maxHeight: 420,
    position: 'relative',
  },
  face: {
    minHeight: 300,
    maxHeight: 420,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.md,
    backfaceVisibility: 'hidden',
  },
  backFace: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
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
    flexShrink: 1,
  },
  hintBox: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  flipHint: {
    textAlign: 'center',
  },
});
