import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList } from '../../../navigation/types';
import { upsert } from '../../../repositories/store';
import { tokens } from '../../../theme/tokens';
import { createId } from '../../../utils/id';

type Navigation = NativeStackNavigationProp<CustomerStackParamList>;

const FAQ = [
  {
    question: 'Bagaimana cara memesan layanan?',
    answer: 'Buka Cari Layanan, pilih usaha terverifikasi, pilih layanan, tentukan tanggal, jam, alamat, metode pembayaran, lalu kirim pesanan.',
  },
  {
    question: 'Apa bedanya On-site dan Home Service?',
    answer: 'On-site dilakukan di lokasi usaha. Home Service dilakukan di alamat pelanggan dan dikenakan biaya transportasi sesuai kebijakan mitra.',
  },
  {
    question: 'Bagaimana cara memantau terapis?',
    answer: 'Buka Pesanan Saya, pilih pesanan Home Service, lalu tekan Lihat Pelacakan. Lokasi diperbarui berkala saat mitra membagikan posisi terapis.',
  },
  {
    question: 'Bagaimana cara mengubah kata sandi?',
    answer: 'Buka Profil, isi kata sandi saat ini, kata sandi baru, dan konfirmasi, lalu tekan Perbarui Kata Sandi.',
  },
];

export function HelpScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [open, setOpen] = useState<number | null>(0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submitComplaint = async () => {
    if (!subject.trim() || !message.trim()) {
      setError('Judul dan detail pengaduan wajib diisi.');
      return;
    }
    if (!user) {
      setError('Silakan masuk terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      await upsert('complaints', {
        id: createId('complaint'),
        userId: user.uid,
        userName: user.name,
        phone: user.phone,
        subject: subject.trim(),
        message: message.trim(),
        status: 'baru',
        createdAt: new Date().toISOString(),
      });
      setSubject('');
      setMessage('');
      setNotice('Pengaduan tersimpan. Tim RagaLega akan meninjaunya.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pengaduan gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppBar
        title="Bantuan dan Panduan"
        subtitle="Jawaban untuk pertanyaan umum"
        onClose={() => navigation.goBack()}
        closeConfirmTitle="Tutup bantuan?"
        closeConfirmMessage="Pengaduan yang belum dikirim akan hilang."
      />
      {FAQ.map((item, index) => (
        <Card key={item.question} style={styles.card} onPress={() => setOpen(open === index ? null : index)}>
          <Card.Content>
            <Text variant="titleSmall">{item.question}</Text>
            {open === index ? <Text variant="bodyMedium" style={styles.answer}>{item.answer}</Text> : null}
          </Card.Content>
        </Card>
      ))}
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Kirim Pengaduan</Text>
          <Text variant="bodyMedium" style={styles.answer}>
            Ceritakan masalah pemesanan, pembayaran, atau layanan. Jawaban akan disiapkan tim RagaLega.
          </Text>
          <Field label="Judul Pengaduan" value={subject} onChangeText={setSubject} />
          <Field label="Detail Pengaduan" value={message} onChangeText={setMessage} multiline numberOfLines={4} />
          <Button mode="contained" loading={busy} disabled={busy} onPress={submitComplaint}>
            Kirim Pengaduan
          </Button>
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={() => navigation.navigate('CustomerTabs', { screen: 'Search' })}>
        Mulai Cari Layanan
      </Button>
      <Button onPress={() => navigation.navigate('CustomerTabs', { screen: 'Orders' })}>Lihat Pesanan</Button>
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
  card: { marginBottom: 10, backgroundColor: tokens.color.surface },
  answer: { marginTop: 8, color: tokens.color.textMuted },
});
