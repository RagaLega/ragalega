import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import type { PartnerStackParamList } from '../../../navigation/types';
import { getPartner, getTherapists, savePartner, saveTherapist } from '../../../services/partnerService';
import type { PartnerProfile, Therapist } from '../../../types/business';
import { required } from '../../../utils/validation';
import { tokens } from '../../../theme/tokens';

type Navigation = NativeStackNavigationProp<PartnerStackParamList>;

export function PartnerScheduleScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [open, setOpen] = useState('');
  const [close, setClose] = useState('');
  const [days, setDays] = useState('');
  const [editingTherapistId, setEditingTherapistId] = useState('');
  const [therapistDays, setTherapistDays] = useState('');
  const [therapistTimes, setTherapistTimes] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      const [profile, staff] = await Promise.all([
        getPartner(user.partnerId),
        getTherapists(user.partnerId),
      ]);
      setPartner(profile);
      setTherapists(staff);
      if (profile) {
        setOpen(profile.hours.open);
        setClose(profile.hours.close);
        setDays(profile.hours.days.join(','));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Jadwal gagal dimuat.');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const saveBusinessHours = async () => {
    setError('');
    setNotice('');
    if (!partner || required(open, 'Jam buka') || required(close, 'Jam tutup') || required(days, 'Hari operasional')) {
      setError('Lengkapi jam operasional usaha.');
      return;
    }
    setBusy(true);
    try {
      await savePartner({
        ...partner,
        hours: {
          ...partner.hours,
          open: open.trim(),
          close: close.trim(),
          days: days.split(',').map((item) => item.trim()).filter(Boolean),
        },
      });
      setNotice('Jam operasional berhasil disimpan.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Jam operasional gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const openTherapistSchedule = (therapist: Therapist) => {
    setEditingTherapistId(therapist.id);
    setTherapistDays(therapist.availableDays.join(','));
    setTherapistTimes(therapist.availableTimes.join(','));
  };

  const saveTherapistSchedule = async () => {
    setError('');
    setNotice('');
    const therapist = therapists.find((item) => item.id === editingTherapistId);
    if (!therapist || required(therapistDays, 'Hari tersedia') || required(therapistTimes, 'Jam tersedia')) {
      setError('Pilih terapis dan lengkapi jadwalnya.');
      return;
    }
    setBusy(true);
    try {
      await saveTherapist({
        ...therapist,
        availableDays: therapistDays.split(',').map((item) => item.trim()).filter(Boolean),
        availableTimes: therapistTimes.split(',').map((item) => item.trim()).filter(Boolean),
      });
      setEditingTherapistId('');
      setNotice('Jadwal terapis berhasil disimpan.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Jadwal terapis gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppBar title="Kelola Jadwal" subtitle="Atur jam operasional dan jadwal terapis" />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Jam Operasional Usaha</Text>
          <Field label="Jam Buka (HH:mm)" value={open} onChangeText={setOpen} />
          <Field label="Jam Tutup (HH:mm)" value={close} onChangeText={setClose} />
          <Field label="Hari Operasional (koma)" value={days} onChangeText={setDays} />
          <Button mode="contained" onPress={saveBusinessHours} loading={busy} disabled={busy}>
            Simpan Jam Usaha
          </Button>
        </Card.Content>
      </Card>
      <Text variant="titleMedium" style={styles.section}>Jadwal Terapis</Text>
      {therapists.length === 0 ? <Text variant="bodyMedium">Belum ada terapis terdaftar.</Text> : null}
      {therapists.map((therapist) => (
        <Card key={therapist.id} style={styles.card}>
          <Card.Content>
            <Text variant="titleSmall">{therapist.name}</Text>
            <Text variant="bodyMedium">{therapist.availableDays.join(', ')}</Text>
            <Text variant="bodyMedium">{therapist.availableTimes.join(', ')}</Text>
            {editingTherapistId === therapist.id ? (
              <>
                <Field label="Hari Tersedia (koma)" value={therapistDays} onChangeText={setTherapistDays} />
                <Field label="Jam Tersedia (HH:mm, koma)" value={therapistTimes} onChangeText={setTherapistTimes} />
              </>
            ) : null}
          </Card.Content>
          <Card.Actions>
            <Button
              mode={editingTherapistId === therapist.id ? 'contained' : 'outlined'}
              onPress={() => openTherapistSchedule(therapist)}
            >
              Ubah Jadwal
            </Button>
            {editingTherapistId === therapist.id ? (
              <Button onPress={saveTherapistSchedule} loading={busy} disabled={busy}>
                Simpan
              </Button>
            ) : null}
          </Card.Actions>
        </Card>
      ))}
      <Button onPress={() => navigation.goBack()}>Kembali</Button>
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
  card: { marginBottom: 12, backgroundColor: tokens.color.surface },
  section: { marginTop: 8, marginBottom: 8 },
});
