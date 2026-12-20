import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components';
import { Spacing, Typography } from '@/constants';
import { useTheme } from '@/hooks';

import type { FlashcardModuleInfo } from '../types';

export interface FlashcardModuleStatusProps {
  readonly info: FlashcardModuleInfo;
}

interface StatusRowProps {
  readonly label: string;
  readonly value: string;
}

function StatusRow({ label, value }: StatusRowProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <Text style={[Typography.caption, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[Typography.bodyStrong, styles.rowValue, { color: colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

export function FlashcardModuleStatus({ info }: FlashcardModuleStatusProps) {
  const { colors } = useTheme();

  return (
    <SurfaceCard>
      <Text style={[Typography.subtitle, { color: colors.text }]}>Data Layer Readiness</Text>
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      <StatusRow label="Database file" value={info.databaseName} />
      <StatusRow label="Schema version" value={`v${info.schemaVersion}`} />
      <StatusRow label="Persistence status" value={info.storageStatusLabel} />
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    gap: Spacing.xs,
  },
  rowValue: {
    flexShrink: 1,
  },
});
