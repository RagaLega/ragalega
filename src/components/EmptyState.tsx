import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { tokens } from '../theme/tokens';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.root}>
      <Text variant="titleMedium">{title}</Text>
      <Text variant="bodyMedium" style={styles.description}>
        {description}
      </Text>
      {actionLabel && onAction ? <Button onPress={onAction}>{actionLabel}</Button> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { padding: 24, alignItems: 'center' },
  description: { textAlign: 'center', marginTop: 8, marginBottom: 16, color: tokens.color.textMuted },
});
