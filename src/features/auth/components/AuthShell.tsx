import type { ReactNode } from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Surface, Text } from 'react-native-paper';
import { Screen } from '../../../components/Screen';
import type { AuthStackParamList } from '../../../navigation/types';
import { tokens } from '../../../theme/tokens';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  stepper?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

type Navigation = NativeStackNavigationProp<AuthStackParamList>;

export function AuthShell({ title, subtitle, eyebrow, stepper, children, footer }: AuthShellProps) {
  const navigation = useNavigation<Navigation>();
  const routeName = useNavigationState((state) => state.routes[state.index]?.name);
  const isFormRoute = routeName === 'RegisterCustomer' || routeName === 'RegisterPartner' || routeName === 'EditPartnerRegistration';

  const exit = () => {
    const leave = () => {
      if (navigation.canGoBack()) {
        navigation.goBack();
        return;
      }
      navigation.navigate('RoleSelect');
    };
    if (!isFormRoute) {
      leave();
      return;
    }
    Alert.alert('Batalkan pendaftaran?', 'Data yang belum dikirim akan hilang.', [
      { text: 'Tetap isi', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: leave },
    ]);
  };

  return (
    <Screen>
      <View style={styles.hero}>
        {routeName !== 'RoleSelect' ? (
          <TouchableOpacity style={styles.exitButton} onPress={exit} accessibilityLabel="Batal atau keluar">
            <Text style={styles.exitText}>Batal / Keluar</Text>
          </TouchableOpacity>
        ) : null}
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>RL</Text>
        </View>
        <Text style={styles.eyebrow}>{eyebrow ?? 'RagaLega'}</Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {stepper ? <View style={styles.stepper}>{stepper}</View> : null}
      <Surface style={styles.card}>
        <View style={styles.cardContent}>{children}</View>
      </Surface>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: tokens.color.primary,
    borderRadius: tokens.radius.xl,
    padding: tokens.space.xl,
    marginBottom: tokens.space.lg,
    ...tokens.shadow.hero,
  },
  exitButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    marginBottom: tokens.space.sm,
  },
  exitText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: tokens.color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: tokens.space.md,
  },
  brandMarkText: { color: '#F7E6C4', fontWeight: '700', letterSpacing: 1, fontSize: 14 },
  eyebrow: { color: '#F7E6C4', fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  title: { color: '#FFFFFF', fontSize: 26, fontWeight: '700', marginTop: tokens.space.xs },
  subtitle: { color: '#DCEBE5', fontSize: 14, marginTop: tokens.space.sm, lineHeight: 20 },
  stepper: { marginBottom: tokens.space.md },
  card: {
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.surface,
    ...tokens.shadow.card,
  },
  cardContent: { padding: tokens.space.xl },
  footer: { marginTop: tokens.space.md, alignItems: 'center' },
});
