import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { Field } from '../../../components/Field';
import type { AuthStackParamList } from '../../../navigation/types';
import { findUserByPartnerId, updateUser } from '../../../services/authService';
import { tokens } from '../../../theme/tokens';
import { getPartner, savePartner } from '../../../services/partnerService';
import type { PartnerProfile } from '../../../types/business';
import { required } from '../../../utils/validation';
import { AuthShell } from '../components/AuthShell';
import { SectionCard } from '../components/SectionCard';

type Props = NativeStackScreenProps<AuthStackParamList, 'EditPartnerRegistration'>;

export function EditPartnerRegistrationScreen({ route }: Props) {
  const navigation = useNavigation<Props['navigation']>();
  const { partnerId } = route.params;
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const profile = await getPartner(partnerId);
    setPartner(profile);
    if (profile) {
      setName(profile.name);
      setDescription(profile.description);
      setAddress(profile.address);
      setBankName(profile.bankName);
      setBankAccountNumber(profile.bankAccountNumber);
      setBankAccountName(profile.bankAccountName);
    }
  }, [partnerId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const save = async () => {
    setError('');
    if (!partner) {
      setError('Data mitra tidak ditemukan.');
      return;
    }
    if (
      required(name, 'Nama usaha') ||
      required(description, 'Deskripsi usaha') ||
      required(address, 'Alamat usaha') ||
      required(bankName, 'Nama bank') ||
      required(bankAccountNumber, 'Nomor rekening') ||
      required(bankAccountName, 'Nama pemilik rekening')
    ) {
      setError('Lengkapi seluruh data usaha dan rekening.');
      return;
    }
    setBusy(true);
    try {
      await savePartner({
        ...partner,
        name: name.trim(),
        description: description.trim(),
        address: address.trim(),
        bankName: bankName.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankAccountName: bankAccountName.trim(),
        verificationStatus: 'menunggu',
        rejectionReason: undefined,
      });
      const account = await findUserByPartnerId(partnerId);
      if (account) {
        await updateUser({
          ...account,
          verificationStatus: 'menunggu',
          rejectionReason: undefined,
        });
      }
      navigation.navigate('Login', {
        role: 'partner',
        notice: 'Perbaikan data berhasil dikirim. Status kembali Menunggu Verifikasi.',
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Perbaikan data gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Perbaiki Data Mitra"
      subtitle="Perbarui data yang ditolak, lalu kirim ulang untuk diverifikasi."
      eyebrow="Registrasi Mitra"
      footer={<Button onPress={() => navigation.navigate('Login', { role: 'partner' })}>Kembali ke Login</Button>}
    >
      <>
        {partner?.rejectionReason ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleSmall">Alasan Penolakan</Text>
              <Text variant="bodyMedium">{partner.rejectionReason}</Text>
            </Card.Content>
          </Card>
        ) : null}
        <SectionCard title="Data Usaha" subtitle="Perbaiki informasi yang menyebabkan pendaftaran ditolak.">
          <Field label="Nama Usaha" value={name} onChangeText={setName} />
          <Field label="Deskripsi" value={description} onChangeText={setDescription} multiline numberOfLines={3} />
          <Field label="Alamat Usaha" value={address} onChangeText={setAddress} multiline numberOfLines={2} />
          <Field label="Nama Bank" value={bankName} onChangeText={setBankName} />
          <Field label="Nomor Rekening" value={bankAccountNumber} onChangeText={setBankAccountNumber} />
          <Field label="Nama Pemilik Rekening" value={bankAccountName} onChangeText={setBankAccountName} />
          <Button mode="contained" onPress={save} loading={busy} disabled={busy}>
            Kirim Ulang Data
          </Button>
        </SectionCard>
      </>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, backgroundColor: tokens.color.surface },
});
