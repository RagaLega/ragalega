import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { tokens } from '../../../theme/tokens';

interface SectionCardProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
}

export function SectionCard({ title, subtitle, children }: SectionCardProps) {
  return (
    <View style={styles.root}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surfaceMuted,
    borderRadius: tokens.radius.lg,
    padding: tokens.space.lg,
    marginBottom: tokens.space.lg,
  },
  title: { fontSize: 15, fontWeight: '700', color: tokens.color.text, marginBottom: tokens.space.xs },
  subtitle: { fontSize: 13, color: tokens.color.textMuted, marginBottom: tokens.space.md, lineHeight: 19 },
});
