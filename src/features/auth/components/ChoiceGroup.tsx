import { StyleSheet, View } from 'react-native';
import { Chip, Text } from 'react-native-paper';
import { tokens } from '../../../theme/tokens';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface ChoiceGroupProps<T extends string> {
  label?: string;
  options: Option<T>[];
  values: T[];
  onChange: (values: T[]) => void;
  multiple?: boolean;
}

export function ChoiceGroup<T extends string>({
  label,
  options,
  values,
  onChange,
  multiple = false,
}: ChoiceGroupProps<T>) {
  const toggle = (value: T) => {
    if (!multiple) {
      onChange([value]);
      return;
    }
    onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  };

  return (
    <View style={styles.root}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map((option) => {
          const selected = values.includes(option.value);
          return (
            <Chip
              key={option.value}
              mode="outlined"
              selected={selected}
              onPress={() => toggle(option.value)}
              style={[styles.chip, selected ? styles.chipSelected : null]}
              textStyle={[styles.chipText, selected ? styles.chipTextSelected : null]}
            >
              {option.label}
            </Chip>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginBottom: tokens.space.md },
  label: { fontSize: 13, fontWeight: '600', color: tokens.color.text, marginBottom: tokens.space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space.sm },
  chip: { backgroundColor: tokens.color.surface, borderColor: tokens.color.border },
  chipSelected: { backgroundColor: tokens.color.primarySoft, borderColor: tokens.color.primary },
  chipText: { color: tokens.color.textMuted, fontSize: 13, lineHeight: 18 },
  chipTextSelected: { color: tokens.color.primaryDark, fontWeight: '700' },
});
