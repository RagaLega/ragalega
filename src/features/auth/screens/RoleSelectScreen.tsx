import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Text } from 'react-native-paper';
import { StyleSheet } from 'react-native';
import { tokens } from '../../../theme/tokens';
import type { AuthStackParamList } from '../../../navigation/types';
import { AuthShell } from '../components/AuthShell';
import { SectionCard } from '../components/SectionCard';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'RoleSelect'>;

export function RoleSelectScreen() {
  const navigation = useNavigation<Navigation>();

  return (
    <AuthShell
      title="Pilih peran Anda"
      subtitle="RagaLega melayani pelanggan, mitra usaha, dan administrator."
      eyebrow="RagaLega"
      footer={
        <Text variant="bodyMedium" style={styles.footer}>
          Satu aplikasi untuk mencari layanan, mengelola usaha, dan memverifikasi mitra.
        </Text>
      }
    >
      <SectionCard title="Pelanggan" subtitle="Cari usaha, pesan layanan, dan pantau perjalanan terapis.">
        <Button onPress={() => navigation.navigate('Login', { role: 'customer' })}>Masuk</Button>
        <Button mode="contained" onPress={() => navigation.navigate('RegisterCustomer')}>
          Daftar Pelanggan
        </Button>
      </SectionCard>
      <SectionCard title="Mitra Usaha" subtitle="Kelola profil, layanan, terapis, pesanan, dan keuangan.">
        <Button onPress={() => navigation.navigate('Login', { role: 'partner' })}>Masuk</Button>
        <Button mode="contained" onPress={() => navigation.navigate('RegisterPartner')}>
          Daftar Mitra
        </Button>
      </SectionCard>
      <SectionCard title="Admin" subtitle="Periksa pendaftaran mitra dan tetapkan status verifikasinya.">
        <Button mode="contained" onPress={() => navigation.navigate('Login', { role: 'admin' })}>
          Masuk Admin
        </Button>
      </SectionCard>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  footer: { textAlign: 'center', color: tokens.color.textMuted, lineHeight: 18 },
});
