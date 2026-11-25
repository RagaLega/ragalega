import { useCallback, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import { getCurrentCoordinates } from '../../../services/locationService';
import { deleteTherapist, getTherapists, saveTherapist } from '../../../services/partnerService';
import type { Therapist } from '../../../types/business';
import { createId } from '../../../utils/id';
import { isPhone } from '../../../utils/validation';
import { tokens } from '../../../theme/tokens';

export function TherapistsScreen() {
  const { user } = useAuth();
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [days, setDays] = useState('Senin,Selasa,Rabu,Kamis,Jumat,Sabtu');
  const [times, setTimes] = useState('09:00,14:00,18:00');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      setTherapists(await getTherapists(user.partnerId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Daftar terapis gagal dimuat.');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openForm = (therapist?: Therapist) => {
    setEditingId(therapist?.id ?? null);
    setName(therapist?.name ?? '');
    setPhone(therapist?.phone ?? '');
    setSpecialization(therapist?.specialization ?? '');
    setDays(therapist?.availableDays.join(',') ?? 'Senin,Selasa,Rabu,Kamis,Jumat,Sabtu');
    setTimes(therapist?.availableTimes.join(',') ?? '09:00,14:00,18:00');
    setLatitude(therapist?.latitude ? String(therapist.latitude) : '');
    setLongitude(therapist?.longitude ? String(therapist.longitude) : '');
    setFormVisible(true);
    setError('');
  };

  const useLocation = async () => {
    const coords = await getCurrentCoordinates();
    if (!coords) {
      setError('Izin lokasi ditolak.');
      return;
    }
    setLatitude(String(coords.latitude));
    setLongitude(String(coords.longitude));
  };

  const save = async () => {
    setError('');
    if (!user?.partnerId || !name.trim() || !isPhone(phone)) {
      setError('Nama dan nomor HP terapis wajib valid.');
      return;
    }
    await saveTherapist({
      id: editingId ?? createId('therapist'),
      partnerId: user.partnerId,
      name: name.trim(),
      phone: phone.trim(),
      specialization: specialization.trim() || 'Umum',
      availableDays: days.split(',').map((item) => item.trim()).filter(Boolean),
      availableTimes: times.split(',').map((item) => item.trim()).filter(Boolean),
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
    });
    setFormVisible(false);
    await load();
  };

  const remove = (id: string) => {
    Alert.alert('Hapus terapis?', 'Terapis yang dihapus tidak dapat dikembalikan.', [
      { text: 'Tidak' },
      {
        text: 'Hapus',
        onPress: async () => {
          await deleteTherapist(id);
          await load();
        },
      },
    ]);
  };

  return (
    <Screen>
      <AppBar title="Kelola Terapis" subtitle="Jadwal dan ketersediaan terapis" />
      <Button mode="contained" onPress={() => openForm()}>Tambah Terapis</Button>
      {formVisible ? (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">{editingId ? 'Ubah Terapis' : 'Terapis Baru'}</Text>
            <Field label="Nama Terapis" value={name} onChangeText={setName} />
            <Field label="Nomor HP" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Field label="Spesialisasi" value={specialization} onChangeText={setSpecialization} />
            <Field label="Hari Tersedia (koma)" value={days} onChangeText={setDays} />
            <Field label="Jam Tersedia (koma)" value={times} onChangeText={setTimes} />
            <Field label="Latitude" value={latitude} onChangeText={setLatitude} keyboardType="numeric" />
            <Field label="Longitude" value={longitude} onChangeText={setLongitude} keyboardType="numeric" />
            <Button onPress={useLocation}>Gunakan Lokasi Saat Ini</Button>
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => setFormVisible(false)}>Batal</Button>
            <Button mode="contained" onPress={save}>Simpan</Button>
          </Card.Actions>
        </Card>
      ) : null}
      {therapists.map((therapist) => (
        <Card key={therapist.id} style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">{therapist.name}</Text>
            <Text variant="bodyMedium">{therapist.specialization} - {therapist.phone}</Text>
            <Text variant="bodyMedium">{therapist.availableDays.join(', ')}</Text>
            <Text variant="bodyMedium">{therapist.availableTimes.join(', ')}</Text>
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => openForm(therapist)}>Ubah</Button>
            <Button onPress={() => remove(therapist.id)}>Hapus</Button>
          </Card.Actions>
        </Card>
      ))}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { backgroundColor: tokens.color.surface, marginTop: 12 } });
