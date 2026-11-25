import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button, Text } from 'react-native-paper';
import { tokens } from '../theme/tokens';

interface PhotoPickerProps {
  label: string;
  value?: string;
  onChange: (uri: string) => void;
}

export async function pickImage(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.7,
  });
  if (result.canceled) {
    return null;
  }
  return result.assets[0]?.uri ?? null;
}

export function PhotoPicker({ label, value, onChange }: PhotoPickerProps) {
  const select = async () => {
    const uri = await pickImage();
    if (uri) {
      onChange(uri);
    }
  };
  return (
    <View style={styles.root}>
      <Text variant="labelLarge" style={styles.label}>
        {label}
      </Text>
      <TouchableOpacity onPress={select} style={styles.preview} activeOpacity={0.8}>
        {value ? (
          <Image source={{ uri: value }} style={styles.image} />
        ) : (
          <Text variant="bodyMedium" style={styles.placeholder}>
            Pilih gambar dari galeri
          </Text>
        )}
      </TouchableOpacity>
      <Button mode="outlined" onPress={select}>
        {value ? 'Ganti Gambar' : 'Pilih Gambar'}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginBottom: tokens.space.md },
  label: { color: tokens.color.text, marginBottom: tokens.space.xs, fontWeight: '600' },
  preview: {
    height: 140,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: tokens.space.sm,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  placeholder: { color: tokens.color.textMuted },
});
