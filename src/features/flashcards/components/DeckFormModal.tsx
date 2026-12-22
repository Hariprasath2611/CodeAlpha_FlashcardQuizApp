import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton, SurfaceCard, TextField } from '@/components';
import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';
import type { CreateDeckInput, FlashcardDeck } from '@/types';

import { toUserErrorMessage } from '../services/errorMessages';

export interface DeckFormModalProps {
  readonly visible: boolean;
  readonly editingDeck: FlashcardDeck | null;
  readonly onClose: () => void;
  readonly onSubmit: (input: CreateDeckInput) => Promise<void>;
}

export function DeckFormModal({
  visible,
  editingDeck,
  onClose,
  onSubmit,
}: DeckFormModalProps) {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (visible) {
      setTitle(editingDeck?.title ?? '');
      setDescription(editingDeck?.description ?? '');
      setErrorMessage(null);
      setSaving(false);
      isSubmittingRef.current = false;
    }
  }, [visible, editingDeck]);

  const handleSave = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    if (title.trim().length === 0) {
      setErrorMessage('Deck title is required.');
      return;
    }

    isSubmittingRef.current = true;
    setErrorMessage(null);
    setSaving(true);
    try {
      await onSubmit({
        title,
        description,
      });
      onClose();
    } catch (error: unknown) {
      setErrorMessage(toUserErrorMessage(error, 'Could not save deck.'));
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
              {editingDeck ? 'Edit Deck' : 'New Deck'}
            </Text>

            <TextField
              label="Deck title"
              placeholder="e.g., React Native Fundamentals"
              value={title}
              onChangeText={(next) => {
                setTitle(next);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              maxLength={80}
              editable={!saving}
              autoFocus
            />

            <TextField
              label="Description (optional)"
              placeholder="Short summary of what this deck covers"
              value={description}
              onChangeText={(next) => {
                setDescription(next);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              maxLength={300}
              multiline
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
                label={saving ? 'Saving...' : editingDeck ? 'Save Changes' : 'Create Deck'}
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
