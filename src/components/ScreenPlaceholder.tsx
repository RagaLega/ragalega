import { View } from 'react-native';
import { Text } from 'react-native-paper';

interface ScreenPlaceholderProps {
  title: string;
  description: string;
}

export function ScreenPlaceholder({ title, description }: ScreenPlaceholderProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text variant="headlineSmall">{title}</Text>
      <Text variant="bodyMedium" style={{ marginTop: 8, textAlign: 'center' }}>
        {description}
      </Text>
    </View>
  );
}
