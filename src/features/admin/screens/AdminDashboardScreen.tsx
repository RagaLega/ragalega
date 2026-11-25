import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Screen } from '../../../components/Screen';
import type { AdminStackParamList, AdminTabParamList } from '../../../navigation/types';
import { getAll } from '../../../repositories/store';
import { summarizeFinance } from '../../../services/financeService';
import type { FinanceTransaction } from '../../../types/finance';
import type { Order } from '../../../types/order';
import type { PartnerProfile } from '../../../types/business';
import { formatCurrency } from '../../../utils/format';
import { tokens } from '../../../theme/tokens';

type Navigation = NativeStackNavigationProp<AdminStackParamList & AdminTabParamList>;

export function AdminDashboardScreen() {
  const navigation = useNavigation<Navigation>();
  const [partners, setPartners] = useState<PartnerProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [income, setIncome] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [partnerRows, orderRows, transactions] = await Promise.all([
        getAll<PartnerProfile>('partners'),
        getAll<Order>('orders'),
        getAll<FinanceTransaction>('transactions'),
      ]);
      setPartners(partnerRows);
      setOrders(orderRows);
      setIncome(summarizeFinance(transactions).income);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Ringkasan admin gagal dimuat.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen>
      <AppBar title="Ringkasan Admin" subtitle="Pantau operasional RagaLega" />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Statistik</Text>
          <Text variant="bodyMedium">Total mitra: {partners.length}</Text>
          <Text variant="bodyMedium">Menunggu verifikasi: {partners.filter((item) => item.verificationStatus === 'menunggu').length}</Text>
          <Text variant="bodyMedium">Mitra disetujui: {partners.filter((item) => item.verificationStatus === 'disetujui').length}</Text>
          <Text variant="bodyMedium">Total pesanan: {orders.length}</Text>
          <Text variant="bodyMedium">Pesanan aktif: {orders.filter((item) => !['selesai', 'dibatalkan', 'ditolak'].includes(item.status)).length}</Text>
          <Text variant="bodyMedium">Total pendapatan: {formatCurrency(income)}</Text>
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={() => navigation.navigate('Verification')}>
        Verifikasi Mitra
      </Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { backgroundColor: tokens.color.surface, marginBottom: 12 } });
