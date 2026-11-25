import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { Screen } from '../../../components/Screen';
import { VerificationChip } from '../../../components/StatusChip';
import { useAuth } from '../../../context/AuthContext';
import { getPartner, savePartner } from '../../../services/partnerService';
import type { PartnerProfile } from '../../../types/business';
import type { ServiceMode } from '../../../types/common';

export function PartnerProfileScreen() {
  const { user } = useAuth();
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [open, setOpen] = useState('');
  const [close, setClose] = useState('');
  const [days, setDays] = useState('');
  const [radius, setRadius] = useState('');
  const [transportFee, setTransportFee] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [modes, setModes] = useState<ServiceMode[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const fill = useCallback((profile: PartnerProfile) => {
    setPartner(profile);
    setName(profile.name);
    setDescription(profile.description);
    setAddress(profile.address);
    setOpen(profile.hours.open);
    setClose(profile.hours.close);
    setDays(profile.hours.days.join(','));
    setRadius(String(profile.homeServiceRadiusKm));
    setTransportFee(String(profile.transportFee));
    setBankName(profile.bankName);
    setBankAccountNumber(profile.bankAccountNumber);
    setBankAccountName(profile.bankAccountName);
    setPhotoUri(profile.photoUri);
    setModes(profile.serviceModes);
  }, []);

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      const profile = await getPartner(user.partnerId);
      if (profile) {
        fill(profile);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Profil usaha gagal dimuat.');
    }
  }, [fill, user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const toggleMode = (mode: ServiceMode) => {
    setModes((current) =>
      current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode],
    );
  };

  const save = async () => {
    setError('');
    setNotice('');
    if (!partner || !name.trim() || !address.trim()) {
      setError('Nama dan alamat usaha wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      await savePartner({
        ...partner,
        name: name.trim(),
        description: description.trim(),
        address: address.trim(),
        hours: {
          open,
          close,
          days: days.split(',').map((item) => item.trim()).filter(Boolean),
        },
        homeServiceRadiusKm: Number(radius) || 0,
        transportFee: Number(transportFee) || 0,
        bankName,
        bankAccountNumber,
        bankAccountName,
        photoUri,
        serviceModes: modes,
      });
      setNotice('Profil usaha berhasil disimpan.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Profil usaha gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  if (!partner) {
    return (
      <Screen>
        <AppBar title="Profil Usaha" />
        <Text variant="bodyMedium">Data usaha tidak ditemukan.</Text>
        <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
          {error}
        </Snackbar>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppBar title="Profil Usaha" subtitle={partner.name} />
      <VerificationChip status={partner.verificationStatus} />
      {partner.rejectionReason ? <Text variant="bodyMedium">{partner.rejectionReason}</Text> : null}
      <Field label="Nama Usaha" value={name} onChangeText={setName} />
      <Field label="Deskripsi" value={description} onChangeText={setDescription} multiline numberOfLines={3} />
      <Field label="Alamat" value={address} onChangeText={setAddress} />
      <Field label="Jam Buka" value={open} onChangeText={setOpen} />
      <Field label="Jam Tutup" value={close} onChangeText={setClose} />
      <Field label="Hari Operasional (koma)" value={days} onChangeText={setDays} />
      <Text variant="labelLarge" style={styles.label}>Jenis Layanan</Text>
      <Button mode={modes.includes('onsite') ? 'contained' : 'outlined'} onPress={() => toggleMode('onsite')}>On-site</Button>
      <Button mode={modes.includes('home') ? 'contained' : 'outlined'} onPress={() => toggleMode('home')}>Home Service</Button>
      <Field label="Radius Home Service (km)" value={radius} onChangeText={setRadius} keyboardType="numeric" />
      <Field label="Biaya Transportasi" value={transportFee} onChangeText={setTransportFee} keyboardType="numeric" />
      <Field label="Nama Bank" value={bankName} onChangeText={setBankName} />
      <Field label="Nomor Rekening" value={bankAccountNumber} onChangeText={setBankAccountNumber} />
      <Field label="Nama Pemilik Rekening" value={bankAccountName} onChangeText={setBankAccountName} />
      <PhotoPicker label="Foto Usaha" value={photoUri} onChange={setPhotoUri} />
      <Button mode="contained" onPress={save} loading={busy} disabled={busy}>Simpan Profil Usaha</Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
      <Snackbar visible={Boolean(notice)} onDismiss={() => setNotice('')} duration={3000}>
        {notice}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({ label: { marginTop: 12, marginBottom: 4 } });
