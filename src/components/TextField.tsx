import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

export interface TextFieldProps extends TextInputProps {
  readonly label: string;
  readonly error?: string | null;
  readonly helperText?: string;
}

export function TextField({
  label,
  error,
  helperText,
  multiline = false,
  style,
  ...rest
}: TextFieldProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[Typography.bodyStrong, { color: colors.text }]}>{label}</Text>
      <TextInput
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: error ? colors.danger : colors.border,
            color: colors.text,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[Typography.caption, { color: colors.danger }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[Typography.caption, { color: colors.textMuted }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  input: {
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: 15,
    lineHeight: 21,
  },
  multilineInput: {
    minHeight: 92,
    paddingTop: Spacing.md,
  },
});
