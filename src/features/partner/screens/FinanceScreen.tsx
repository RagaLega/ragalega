import { useCallback, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { PhotoPicker, pickImage } from '../../../components/PhotoPicker';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import { tokens } from '../../../theme/tokens';
import {
  addExpense,
  exportFinanceExcel,
  exportFinanceWord,
  listPartnerFinance,
  summarizeFinance,
} from '../../../services/financeService';
import type { FinanceTransaction } from '../../../types/finance';
import { formatCurrency, formatDate } from '../../../utils/format';

export function FinanceScreen() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [formVisible, setFormVisible] = useState(false);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [proofUri, setProofUri] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      setTransactions(await listPartnerFinance(user.partnerId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Data keuangan gagal dimuat.');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const summary = summarizeFinance(transactions);

  const saveExpense = async () => {
    setError('');
    if (!user?.partnerId || Number(amount) <= 0 || !category.trim()) {
      setError('Jumlah dan kategori pengeluaran wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      await addExpense({
        partnerId: user.partnerId,
        amount: Number(amount),
        category: category.trim(),
        note: note.trim(),
        proofUri,
      });
      setAmount('');
      setCategory('');
      setNote('');
      setProofUri(undefined);
      setFormVisible(false);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pengeluaran gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const exportFile = async (kind: 'excel' | 'word') => {
    if (transactions.length === 0) {
      setError('Belum ada transaksi untuk diekspor.');
      return;
    }
    try {
      if (kind === 'excel') {
        await exportFinanceExcel(user?.name ?? 'mitra', transactions);
      } else {
        await exportFinanceWord(user?.name ?? 'mitra', transactions);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Ekspor gagal.');
    }
  };

  return (
    <Screen>
      <AppBar title="Keuangan Mitra" subtitle="Pendapatan, pengeluaran, dan laporan" />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Ringkasan</Text>
          <Text variant="bodyMedium">Pendapatan: {formatCurrency(summary.income)}</Text>
          <Text variant="bodyMedium">Pengeluaran: {formatCurrency(summary.expense)}</Text>
          <Text variant="titleMedium">Saldo: {formatCurrency(summary.balance)}</Text>
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={() => setFormVisible(true)}>Tambah Pengeluaran</Button>
      <Button onPress={() => exportFile('excel')}>Ekspor Excel (CSV)</Button>
      <Button onPress={() => exportFile('word')}>Ekspor Word (HTML)</Button>
      {formVisible ? (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">Pengeluaran Baru</Text>
            <Field label="Jumlah" value={amount} onChangeText={setAmount} keyboardType="numeric" />
            <Field label="Kategori" value={category} onChangeText={setCategory} />
            <Field label="Catatan" value={note} onChangeText={setNote} multiline numberOfLines={2} />
            <PhotoPicker label="Bukti Pengeluaran" value={proofUri} onChange={setProofUri} />
            <Button onPress={async () => setProofUri((await pickImage()) ?? proofUri)}>Pilih dari Galeri</Button>
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => setFormVisible(false)}>Batal</Button>
            <Button mode="contained" onPress={saveExpense} loading={busy} disabled={busy}>Simpan</Button>
          </Card.Actions>
        </Card>
      ) : null}
      <Text variant="titleMedium" style={styles.section}>Riwayat Transaksi</Text>
      {transactions.map((item) => (
        <Card key={item.id} style={styles.card}>
          <Card.Content>
            <Text variant="titleSmall">{item.category}</Text>
            <Text variant="bodyMedium">{formatDate(item.date)} - {item.status}</Text>
            <Text variant="bodyMedium">{formatCurrency(item.amount)}</Text>
            {item.note ? <Text variant="bodyMedium">{item.note}</Text> : null}
            {item.proofUri ? <Image source={{ uri: item.proofUri }} style={styles.proof} /> : null}
          </Card.Content>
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
  proof: { width: '100%', height: 160, borderRadius: tokens.radius.md, marginTop: 8 },
  section: { marginTop: 16, marginBottom: 8 },
});
