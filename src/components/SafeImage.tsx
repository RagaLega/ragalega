import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { ImageStyle, StyleProp, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from 'react-native-paper';
import { tokens } from '../theme/tokens';

interface SafeImageProps {
  uri?: string;
  label: string;
  style?: StyleProp<ImageStyle>;
}

function initialsFrom(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.length > 0 ? parts.map((part) => part.charAt(0).toUpperCase()).join('') : 'RL';
}

export function SafeImage({ uri, label, style }: SafeImageProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const failed = !uri || failedUri === uri;
  const flattened = StyleSheet.flatten(style) as
    | { height?: number | string; borderRadius?: number; marginHorizontal?: number; marginTop?: number }
    | undefined;
  const fallbackStyle: ViewStyle = {
    height: typeof flattened?.height === 'number' ? flattened.height : 120,
    borderRadius: typeof flattened?.borderRadius === 'number' ? flattened.borderRadius : 12,
    marginHorizontal: typeof flattened?.marginHorizontal === 'number' ? flattened.marginHorizontal : undefined,
    marginTop: typeof flattened?.marginTop === 'number' ? flattened.marginTop : undefined,
  };

  if (failed) {
    return (
      <View style={[styles.fallback, fallbackStyle]} accessibilityLabel={`${label}, gambar tidak tersedia`}>
        <MaterialCommunityIcons name="spa" size={30} color={tokens.color.primaryDark} />
        <Text variant="labelLarge" style={styles.initials}>{initialsFrom(label)}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="cover"
      accessibilityLabel={label}
      onError={() => setFailedUri(uri ?? null)}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: tokens.color.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space.xs,
    overflow: 'hidden',
  },
  initials: { color: tokens.color.primaryDark, fontWeight: '700', letterSpacing: 1 },
});
