import { StyleSheet, View } from 'react-native';
import { HelperText, TextInput } from 'react-native-paper';
import { tokens } from '../theme/tokens';

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  helper?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  multiline?: boolean;
  numberOfLines?: number;
  disabled?: boolean;
}

export function Field({
  label,
  value,
  onChangeText,
  error,
  helper,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  maxLength,
  multiline,
  numberOfLines,
  disabled,
}: FieldProps) {
  return (
    <View style={styles.root}>
      <TextInput
        label={label}
        value={value}
        onChangeText={onChangeText}
        mode="outlined"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        multiline={multiline}
        numberOfLines={numberOfLines}
        disabled={disabled}
        error={Boolean(error)}
        outlineColor={tokens.color.border}
        activeOutlineColor={tokens.color.primary}
        style={styles.input}
      />
      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : helper ? (
        <HelperText type="info" visible style={styles.helper}>
          {helper}
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginBottom: tokens.space.sm },
  input: { backgroundColor: tokens.color.surface },
  helper: { color: tokens.color.textMuted },
});
