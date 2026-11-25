import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Snackbar, Text } from 'react-native-paper';
import { Field } from '../../../components/Field';
import { tokens } from '../../../theme/tokens';
import type { UserRole } from '../../../types/common';
import { isPhone } from '../../../utils/validation';
import { useAuth } from '../../../context/AuthContext';
import type { AuthStackParamList } from '../../../navigation/types';
import { AuthShell } from '../components/AuthShell';
import { SectionCard } from '../components/SectionCard';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;
type Navigation = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const CONTENT: Record<UserRole, { title: string; subtitle: string; hint: string }> = {
  customer: {
    title: 'Masuk Pelanggan',
    subtitle: 'Nama, nomor HP, dan kata sandi sesuai data pendaftaran.',
    hint: 'Belum punya akun? Daftar sebagai pelanggan untuk mulai memesan layanan.',
  },
  partner: {
    title: 'Masuk Mitra Usaha',
    subtitle: 'Kelola layanan, terapis, pesanan, dan keuangan usaha Anda.',
    hint: 'Akun mitra hanya dapat digunakan setelah disetujui admin.',
  },
  admin: {
    title: 'Masuk Admin',
    subtitle: 'Verifikasi pendaftaran mitra usaha RagaLega.',
    hint: 'Akun admin dibuat dari konfigurasi lingkungan yang disiapkan administrator.',
  },
};

export function LoginScreen({ route }: Props) {
  const navigation = useNavigation<Navigation>();
  const { signIn } = useAuth();
  const role = route.params?.role ?? 'customer';
  const copy = CONTENT[role];
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(() => route.params?.notice ?? '');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!isPhone(phone)) {
      setError('Nomor HP harus berisi 10-15 angka.');
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      return;
    }
    if (role === 'customer' && !name.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const user = await signIn(phone, password, role, role === 'customer' ? name : undefined);
      if (user.role === 'partner' && user.verificationStatus !== 'disetujui') {
        Alert.alert(
          'Akun belum dapat digunakan',
          user.verificationStatus === 'menunggu'
            ? 'Pendaftaran masih menunggu verifikasi admin.'
            : `Pendaftaran ditolak. ${user.rejectionReason ?? 'Perbaiki data dan kirim ulang.'}`,
          [
            { text: 'Tutup' },
            ...(user.verificationStatus === 'ditolak' && user.partnerId
              ? [{ text: 'Perbaiki Data', onPress: () => navigation.navigate('EditPartnerRegistration', { partnerId: user.partnerId ?? '' }) }]
              : []),
          ],
        );
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Login gagal.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={copy.title}
      subtitle={copy.subtitle}
      eyebrow="Selamat datang kembali"
      footer={<Button onPress={() => navigation.navigate('RoleSelect')}>Kembali pilih peran</Button>}
    >
      <SectionCard>
        {role === 'customer' ? (
          <Field
            label="Nama Lengkap"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            helper="Gunakan nama yang Anda daftarkan."
          />
        ) : null}
        <Field
          label="Nomor HP"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={15}
        />
        <Field label="Kata Sandi" value={password} onChangeText={setPassword} secureTextEntry />
        <Text variant="bodyMedium" style={styles.hint}>
          {copy.hint}
        </Text>
        <Button mode="contained" onPress={submit} loading={busy} disabled={busy} style={styles.submit}>
          Masuk
        </Button>
        {role === 'customer' ? (
          <Button onPress={() => navigation.navigate('RegisterCustomer')}>Belum punya akun? Daftar</Button>
        ) : null}
        {role === 'partner' ? (
          <Button onPress={() => navigation.navigate('RegisterPartner')}>Daftar Mitra Usaha</Button>
        ) : null}
      </SectionCard>
      <Snackbar
        visible={Boolean(error || notice)}
        onDismiss={() => {
          setError('');
          setNotice('');
        }}
        duration={5000}
      >
        {error || notice}
      </Snackbar>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  hint: { color: tokens.color.textMuted, marginBottom: tokens.space.md, lineHeight: 18 },
  submit: { marginTop: tokens.space.sm, marginBottom: tokens.space.sm },
});
