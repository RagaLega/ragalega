import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList, CustomerTabParamList } from '../../../navigation/types';
import { changePassword as changeAuthPassword } from '../../../services/authService';
import { tokens } from '../../../theme/tokens';
import { ensureNotificationPermission } from '../../../services/notificationService';
import { isStrongPassword, passwordError } from '../../../utils/validation';

type Navigation = NativeStackNavigationProp<CustomerStackParamList & CustomerTabParamList>;

export function ProfileScreen() {
  const navigation = useNavigation<Navigation>();
  const { user, saveProfile, signOut, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const saveProfileData = async () => {
    setError('');
    setNotice('');
    if (!name.trim()) {
      setError('Nama wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      await saveProfile({ name: name.trim(), address: address.trim() });
      await refreshUser();
      setNotice('Profil berhasil disimpan.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Profil gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    setError('');
    setNotice('');
    const message = passwordError(newPassword);
    if (message || !isStrongPassword(newPassword) || newPassword !== confirmPassword) {
      setError(message ?? 'Konfirmasi kata sandi tidak sesuai.');
      return;
    }
    setBusy(true);
    try {
      await changeAuthPassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('Kata sandi berhasil diperbarui.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Kata sandi gagal diperbarui.');
    } finally {
      setBusy(false);
    }
  };

  const enableNotifications = async () => {
    const granted = await ensureNotificationPermission();
    setNotice(granted ? 'Notifikasi diaktifkan.' : 'Izin notifikasi ditolak.');
  };

  return (
    <Screen>
      <AppBar title="Profil Pelanggan" subtitle={user?.phone ?? ''} />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">{user?.name}</Text>
          <Text variant="bodyMedium">{user?.phone}</Text>
          <Text variant="bodyMedium">Peran: Pelanggan</Text>
          <Text variant="bodyMedium">Favorit: {user?.favoritePartnerIds.length ?? 0} usaha</Text>
        </Card.Content>
      </Card>
      <Field label="Nama Lengkap" value={name} onChangeText={setName} />
      <Field label="Alamat" value={address} onChangeText={setAddress} />
      <Button mode="contained" onPress={saveProfileData} loading={busy} disabled={busy}>
        Simpan Profil
      </Button>
      <Text variant="titleMedium" style={styles.section}>Ubah Kata Sandi</Text>
      <Field label="Kata Sandi Saat Ini" value={oldPassword} onChangeText={setOldPassword} secureTextEntry />
      <Field label="Kata Sandi Baru" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
      <Field label="Konfirmasi Kata Sandi Baru" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
      <Button onPress={changePassword} loading={busy} disabled={busy}>
        Perbarui Kata Sandi
      </Button>
      <Button onPress={enableNotifications}>Aktifkan Notifikasi</Button>
      <Button onPress={() => navigation.navigate('Help')}>Bantuan dan Panduan</Button>
      <Button onPress={signOut}>Keluar</Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
      <Snackbar visible={Boolean(notice)} onDismiss={() => setNotice('')} duration={3000}>
        {notice}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.color.surface, marginBottom: 12 },
  section: { marginTop: 12, marginBottom: 8 },
});
