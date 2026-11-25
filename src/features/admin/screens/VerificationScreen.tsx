import { useCallback, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { VerificationChip } from '../../../components/StatusChip';
import { tokens } from '../../../theme/tokens';
import { getAll } from '../../../repositories/store';
import { findUserByPartnerId, getUser, updateUser } from '../../../services/authService';
import { setPartnerVerification } from '../../../services/partnerService';
import type { PartnerVerificationStatus } from '../../../types/common';
import type { PartnerProfile } from '../../../types/business';
import type { UserProfile } from '../../../types/user';

type Filter = 'semua' | PartnerVerificationStatus;

export function VerificationScreen() {
  const [partners, setPartners] = useState<PartnerProfile[]>([]);
  const [filter, setFilter] = useState<Filter>('menunggu');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [owner, setOwner] = useState<UserProfile | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const resolveOwner = useCallback(async (partner: PartnerProfile) => {
    if (partner.ownerId) {
      const account = await getUser(partner.ownerId);
      if (account) {
        return account;
      }
    }
    return findUserByPartnerId(partner.id);
  }, []);

  const load = useCallback(async () => {
    try {
      const rows = await getAll<PartnerProfile>('partners');
      setPartners(rows);
      const selected = rows.find((item) => item.id === selectedId);
      setOwner(selected ? await resolveOwner(selected) : null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Data verifikasi gagal dimuat.');
    }
  }, [resolveOwner, selectedId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const decide = async (status: 'disetujui' | 'ditolak') => {
    setError('');
    setNotice('');
    if (!selectedId) {
      setError('Pilih mitra terlebih dahulu.');
      return;
    }
    if (status === 'ditolak' && !reason.trim()) {
      setError('Alasan penolakan wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const selectedPartner = partners.find((item) => item.id === selectedId);
      const account = selectedPartner ? await resolveOwner(selectedPartner) : null;
      await setPartnerVerification(selectedId, status, reason.trim());
      if (account) {
        await updateUser({
          ...account,
          verificationStatus: status,
          rejectionReason: status === 'ditolak' ? reason.trim() : undefined,
        });
      }
      setNotice(status === 'disetujui' ? 'Mitra disetujui.' : 'Mitra ditolak.');
      setReason('');
      setSelectedId(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Verifikasi gagal.');
    } finally {
      setBusy(false);
    }
  };

  const visible = partners.filter((item) => filter === 'semua' || item.verificationStatus === filter);
  const selected = partners.find((item) => item.id === selectedId) ?? null;

  return (
    <Screen>
      <AppBar title="Verifikasi Mitra" subtitle="Periksa data dan dokumen pendaftaran" />
      {(['menunggu', 'disetujui', 'ditolak', 'semua'] as Filter[]).map((item) => (
        <Button key={item} mode={filter === item ? 'contained' : 'outlined'} onPress={() => setFilter(item)}>
          {item === 'menunggu' ? 'Menunggu' : item === 'disetujui' ? 'Disetujui' : item === 'ditolak' ? 'Ditolak' : 'Semua'}
        </Button>
      ))}
      {visible.length === 0 ? <Text variant="bodyMedium" style={styles.muted}>Tidak ada mitra pada filter ini.</Text> : null}
      {visible.map((partner) => (
        <Card key={partner.id} style={styles.card} onPress={() => setSelectedId(partner.id)}>
          <Card.Content>
            <Text variant="titleMedium">{partner.name}</Text>
            <Text variant="bodyMedium">Pemilik: {partner.ownerName}</Text>
            <Text variant="bodyMedium">{partner.address}</Text>
            <VerificationChip status={partner.verificationStatus} />
          </Card.Content>
        </Card>
      ))}
      {selected ? (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">Detail {selected.name}</Text>
            <Text variant="bodyMedium">Pemilik: {selected.ownerName}</Text>
            <Text variant="bodyMedium">Kategori: {selected.category}</Text>
            <Text variant="bodyMedium">{selected.description}</Text>
            <Text variant="bodyMedium">Bank: {selected.bankName} - {selected.bankAccountNumber} - {selected.bankAccountName}</Text>
            <Text variant="bodyMedium">Radius home service: {selected.homeServiceRadiusKm} km</Text>
            <Text variant="bodyMedium">Biaya transportasi: {selected.transportFee}</Text>
            {selected.photoUri ? <Image source={{ uri: selected.photoUri }} style={styles.image} /> : null}
            {selected.documentUris.map((uri, index) => (
              <Image key={`${uri}-${index}`} source={{ uri }} style={styles.image} />
            ))}
            {owner ? <Text variant="bodyMedium">Akun: {owner.phone}</Text> : null}
            {selected.rejectionReason ? <Text variant="bodyMedium">{selected.rejectionReason}</Text> : null}
            <Field label="Alasan Penolakan" value={reason} onChangeText={setReason} multiline numberOfLines={2} />
          </Card.Content>
          <Card.Actions>
            <Button mode="contained" loading={busy} onPress={() => decide('disetujui')}>Setujui</Button>
            <Button loading={busy} onPress={() => decide('ditolak')}>Tolak</Button>
          </Card.Actions>
        </Card>
      ) : null}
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
  card: { backgroundColor: tokens.color.surface, marginTop: 12 },
  image: { width: '100%', height: 180, borderRadius: 10, marginTop: 8 },
  muted: { marginTop: 12, color: tokens.color.textMuted, fontSize: 13, lineHeight: 18 },
});
