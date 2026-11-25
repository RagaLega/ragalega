import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { tokens } from '../../../theme/tokens';

interface RegistrationStepperProps {
  labels: string[];
  current: number;
}

export function RegistrationStepper({ labels, current }: RegistrationStepperProps) {
  return (
    <View style={styles.row}>
      {labels.map((label, index) => {
        const number = index + 1;
        const active = number === current;
        const done = number < current;
        return (
          <Fragment key={label}>
            <View style={styles.item}>
              <View style={[styles.dot, active ? styles.dotActive : null, done ? styles.dotDone : null]}>
                <Text style={[styles.dotText, active || done ? styles.dotTextActive : null]}>
                  {number}
                </Text>
              </View>
              <Text
                style={[styles.label, active ? styles.labelActive : null, done ? styles.labelDone : null]}
                numberOfLines={2}
              >
                {label}
              </Text>
            </View>
            {index < labels.length - 1 ? <View style={styles.line} /> : null}
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  item: { flex: 1, minWidth: 0, alignItems: 'center' },
  dot: {
    width: 28,
    height: 28,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: { backgroundColor: tokens.color.primary, borderColor: tokens.color.primary },
  dotDone: { backgroundColor: tokens.color.primarySoft, borderColor: tokens.color.primary },
  dotText: { fontSize: 13, fontWeight: '700', color: tokens.color.textMuted },
  dotTextActive: { color: '#FFFFFF' },
  label: { fontSize: 13, lineHeight: 17, textAlign: 'center', color: tokens.color.textMuted, marginTop: tokens.space.xs },
  labelActive: { color: tokens.color.primary, fontWeight: '700' },
  labelDone: { color: tokens.color.primaryDark },
  line: { flex: 1, height: 1, backgroundColor: tokens.color.border, marginTop: 14 },
});
