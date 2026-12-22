import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton, SurfaceCard, TextField } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { Flashcard, FlashcardDifficulty } from '@/types';

import { toUserErrorMessage } from '../services/errorMessages';

export interface FlashcardFormValues {
  readonly question: string;
  readonly answer: string;
  readonly difficulty: FlashcardDifficulty;
  readonly hint?: string;
}

export interface FlashcardFormModalProps {
  readonly visible: boolean;
  readonly editingCard: Flashcard | null;
  readonly onClose: () => void;
  readonly onSubmit: (values: FlashcardFormValues) => Promise<void>;
}

const DIFFICULTY_OPTIONS: readonly { readonly value: FlashcardDifficulty; readonly label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export function FlashcardFormModal({
  visible,
  editingCard,
  onClose,
  onSubmit,
}: FlashcardFormModalProps) {
  const { colors } = useTheme();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState('');
  const [difficulty, setDifficulty] = useState<FlashcardDifficulty>('medium');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (visible) {
      setQuestion(editingCard?.question ?? '');
      setAnswer(editingCard?.answer ?? '');
      setHint(editingCard?.hint ?? '');
      setDifficulty(editingCard?.difficulty ?? 'medium');
      setErrorMessage(null);
      setSaving(false);
      isSubmittingRef.current = false;
    }
  }, [visible, editingCard]);

  const handleSave = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    if (question.trim().length === 0) {
      setErrorMessage('Question cannot be empty.');
      return;
    }
    if (answer.trim().length === 0) {
      setErrorMessage('Answer cannot be empty.');
      return;
    }

    isSubmittingRef.current = true;
    setErrorMessage(null);
    setSaving(true);
    try {
      await onSubmit({
        question,
        answer,
        difficulty,
        hint,
      });
      onClose();
    } catch (error: unknown) {
      setErrorMessage(toUserErrorMessage(error, 'Could not save flashcard.'));
    } finally {
      isSubmittingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={saving ? undefined : onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}>
        <ScrollView
          contentContainerStyle={styles.scrollCenter}
          keyboardShouldPersistTaps="handled">
          <SurfaceCard style={styles.modalCard}>
            <Text style={[Typography.subtitle, { color: colors.text }]}>
              {editingCard ? 'Edit Flashcard' : 'New Flashcard'}
            </Text>

            <TextField
              label="Question"
              placeholder="Enter the prompt or question"
              value={question}
              onChangeText={(next) => {
                setQuestion(next);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              multiline
              editable={!saving}
              autoFocus
            />

            <TextField
              label="Answer"
              placeholder="Enter the expected answer"
              value={answer}
              onChangeText={(next) => {
                setAnswer(next);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              multiline
              editable={!saving}
            />

            <View style={styles.difficultySection}>
              <Text style={[Typography.bodyStrong, { color: colors.text }]}>Difficulty</Text>
              <View style={styles.difficultyRow}>
                {DIFFICULTY_OPTIONS.map((option) => {
                  const selected = difficulty === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      disabled={saving}
                      onPress={() => setDifficulty(option.value)}
                      style={[
                        styles.difficultyOption,
                        {
                          backgroundColor: selected
                            ? colors.primarySoft
                            : colors.surfaceMuted,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          Typography.caption,
                          styles.difficultyText,
                          {
                            color: selected
                              ? colors.primarySoftText
                              : colors.textSecondary,
                          },
                        ]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <TextField
              label="Hint (optional)"
              placeholder="Optional clue shown on this card"
              value={hint}
              onChangeText={setHint}
              editable={!saving}
            />

            {errorMessage ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                ]}>
                <Text style={[Typography.caption, { color: colors.dangerSoftText }]}>
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            <View style={styles.actions}>
              <PrimaryButton
                label="Cancel"
                variant="secondary"
                disabled={saving}
                style={styles.actionButton}
                onPress={onClose}
              />
              <PrimaryButton
                label={saving ? 'Saving...' : editingCard ? 'Save Changes' : 'Add Card'}
                disabled={saving}
                style={styles.actionButton}
                onPress={() => {
                  void handleSave();
                }}
              />
            </View>
          </SurfaceCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: Spacing.lg,
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
  },
  modalCard: {
    gap: Spacing.lg,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
  },
  difficultySection: {
    gap: Spacing.xs,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  difficultyOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  difficultyText: {
    fontWeight: '600',
  },
  errorBox: {
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
