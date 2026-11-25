import { useCallback, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { SafeImage } from '../../../components/SafeImage';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import type { PartnerStackParamList } from '../../../navigation/types';
import { deleteService, getPartner, getServices, saveService } from '../../../services/partnerService';
import type { ServiceItem } from '../../../types/business';
import { createId } from '../../../utils/id';
import { formatCurrency } from '../../../utils/format';
import { tokens } from '../../../theme/tokens';

type Navigation = NativeStackNavigationProp<PartnerStackParamList>;

export function ServicesScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('60');
  const [description, setDescription] = useState('');
  const [modes, setModes] = useState<('onsite' | 'home')[]>(['onsite', 'home']);
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      setServices(await getServices(user.partnerId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Daftar layanan gagal dimuat.');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openForm = (service?: ServiceItem) => {
    setEditingId(service?.id ?? null);
    setName(service?.name ?? '');
    setPrice(service ? String(service.price) : '');
    setDuration(service ? String(service.durationMinutes) : '60');
    setDescription(service?.description ?? '');
    setModes(service?.modes ?? ['onsite', 'home']);
    setPhotoUri(service?.photoUri);
    setFormVisible(true);
    setError('');
  };

  const toggleMode = (mode: 'onsite' | 'home') => {
    setModes((current) =>
      current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode],
    );
  };

  const save = async () => {
    setError('');
    if (!user?.partnerId || !name.trim() || Number(price) <= 0 || Number(duration) <= 0 || modes.length === 0) {
      setError('Lengkapi nama, harga, durasi, dan jenis layanan.');
      return;
    }
    try {
      const partner = await getPartner(user.partnerId);
      if (!partner) {
        setError('Data usaha tidak ditemukan.');
        return;
      }
      await saveService({
        id: editingId ?? createId('service'),
        partnerId: user.partnerId,
        name: name.trim(),
        category: partner.category,
        description: description.trim() || name.trim(),
        price: Number(price),
        durationMinutes: Number(duration),
        modes,
        photoUri,
      });
      setFormVisible(false);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Layanan gagal disimpan.');
    }
  };

  const remove = (id: string) => {
    Alert.alert('Hapus layanan?', 'Layanan yang dihapus tidak dapat dikembalikan.', [
      { text: 'Tidak' },
      {
        text: 'Hapus',
        onPress: async () => {
          setError('');
          try {
            await deleteService(id);
            await load();
          } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Layanan gagal dihapus.');
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <AppBar
        title="Kelola Layanan"
        subtitle="Harga, durasi, foto, dan jenis layanan"
        onClose={() => (formVisible ? setFormVisible(false) : navigation.goBack())}
        closeConfirmTitle="Tutup formulir layanan?"
        closeConfirmMessage={formVisible ? 'Perubahan layanan yang belum disimpan akan hilang.' : undefined}
      />
      <Button mode="contained" onPress={() => openForm()}>Tambah Layanan</Button>
      {formVisible ? (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">{editingId ? 'Ubah Layanan' : 'Layanan Baru'}</Text>
            <Field label="Nama Layanan" value={name} onChangeText={setName} />
            <Field label="Harga" value={price} onChangeText={setPrice} keyboardType="numeric" />
            <Field label="Durasi (menit)" value={duration} onChangeText={setDuration} keyboardType="numeric" />
            <Field label="Deskripsi" value={description} onChangeText={setDescription} multiline numberOfLines={2} />
            <PhotoPicker label="Foto Layanan" value={photoUri} onChange={setPhotoUri} />
            <Button mode={modes.includes('onsite') ? 'contained' : 'outlined'} onPress={() => toggleMode('onsite')}>On-site</Button>
            <Button mode={modes.includes('home') ? 'contained' : 'outlined'} onPress={() => toggleMode('home')}>Home Service</Button>
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => setFormVisible(false)}>Batal</Button>
            <Button mode="contained" onPress={save}>Simpan</Button>
          </Card.Actions>
        </Card>
      ) : null}
      {services.map((service) => (
        <Card key={service.id} style={styles.card}>
          <SafeImage uri={service.photoUri} label={service.name} style={styles.thumbnail} />
          <Card.Content>
            <Text variant="titleMedium">{service.name}</Text>
            <Text variant="bodySmall" style={styles.muted}>{service.description}</Text>
            <Text variant="bodyMedium">{formatCurrency(service.price)} / {service.durationMinutes} menit</Text>
            <Text variant="bodyMedium">{service.modes.join(', ')}</Text>
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => openForm(service)}>Ubah</Button>
            <Button onPress={() => remove(service.id)}>Hapus</Button>
          </Card.Actions>
        </Card>
      ))}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.color.surface, marginTop: 12 },
  thumbnail: { height: 120, borderRadius: 12, marginHorizontal: 12, marginTop: 12 },
  muted: { color: tokens.color.textMuted, marginTop: 4 },
});
