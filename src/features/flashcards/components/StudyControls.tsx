import { StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components';
import { Spacing } from '@/constants';

export interface StudyControlsProps {
  readonly canGoPrevious: boolean;
  readonly canGoNext: boolean;
  readonly isLastCard: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
  readonly onFinish: () => void;
}

export function StudyControls({
  canGoPrevious,
  canGoNext,
  isLastCard,
  onPrevious,
  onNext,
  onFinish,
}: StudyControlsProps) {
  return (
    <View style={styles.row}>
      <PrimaryButton
        label="Previous Card"
        variant="secondary"
        disabled={!canGoPrevious}
        accessibilityLabel="Previous card"
        accessibilityState={{ disabled: !canGoPrevious }}
        style={styles.button}
        onPress={onPrevious}
      />
      {isLastCard ? (
        <PrimaryButton
          label="Finish Study"
          accessibilityLabel="Finish study session"
          style={styles.button}
          onPress={onFinish}
        />
      ) : (
        <PrimaryButton
          label="Next Card"
          disabled={!canGoNext}
          accessibilityLabel="Next card"
          accessibilityState={{ disabled: !canGoNext }}
          style={styles.button}
          onPress={onNext}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  button: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
});
