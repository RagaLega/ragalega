import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { SectionCard } from './SectionCard';
import { tokens } from '../../../theme/tokens';

export interface SummaryRow {
  label: string;
  value: string;
}

export function RegistrationSummary({ title, rows }: { title: string; rows: SummaryRow[] }) {
  return (
    <SectionCard title={title}>
      {rows.map((row) => (
        <View key={`${row.label}-${row.value}`} style={styles.row}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={styles.value}>{row.value || '-'}</Text>
        </View>
      ))}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderBottomWidth: 1,
    borderBottomColor: tokens.color.border,
  },
  label: { flex: 1, fontSize: 13, lineHeight: 18, color: tokens.color.textMuted },
  value: { flex: 1.4, fontSize: 14, lineHeight: 18, color: tokens.color.text, fontWeight: '600', textAlign: 'right' },
});
