import type { ReactNode } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { IconButton, Text } from 'react-native-paper';
import { tokens } from '../theme/tokens';

interface AppBarProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  onClose?: () => void;
  closeConfirmTitle?: string;
  closeConfirmMessage?: string;
}

export function AppBar({ title, subtitle, action, onClose, closeConfirmTitle, closeConfirmMessage }: AppBarProps) {
  const requestClose = () => {
    if (!onClose) {
      return;
    }
    if (!closeConfirmMessage) {
      onClose();
      return;
    }
    Alert.alert(closeConfirmTitle ?? 'Keluar dari Formulir?', closeConfirmMessage, [
      { text: 'Lanjut Mengisi' },
      { text: 'Keluar', style: 'destructive', onPress: onClose },
    ]);
  };

  return (
    <View style={styles.root}>
      <View style={styles.text}>
        <View style={styles.copy}>
          <Text variant="headlineSmall" style={styles.title}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="bodyMedium" style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>
          {action}
          {onClose ? (
            <IconButton
              icon={({ color }) => <MaterialCommunityIcons name="close" size={20} color={color} />}
              size={20}
              onPress={requestClose}
              style={styles.closeButton}
              accessibilityLabel="Keluar dari formulir"
            />
          ) : null}
        </View>
      </View>
      <View style={styles.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginBottom: tokens.space.xl },
  text: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.space.md,
  },
  copy: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: tokens.space.xs },
  closeButton: {
    margin: 0,
    padding: 6,
    borderRadius: 18,
    backgroundColor: tokens.color.surfaceMuted,
  },
  title: { fontWeight: '700', color: tokens.color.text },
  subtitle: { color: tokens.color.textMuted, marginTop: tokens.space.xs },
  accent: {
    width: 44,
    height: 4,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.accent,
    marginTop: tokens.space.md,
  },
});
