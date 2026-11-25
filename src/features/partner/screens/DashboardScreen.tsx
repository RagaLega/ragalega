import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Screen } from '../../../components/Screen';
import { VerificationChip } from '../../../components/StatusChip';
import { useAuth } from '../../../context/AuthContext';
import type { PartnerStackParamList, PartnerTabParamList } from '../../../navigation/types';
import { summarizeFinance, listPartnerFinance } from '../../../services/financeService';
import { listPartnerOrders } from '../../../services/orderService';
import { getPartner } from '../../../services/partnerService';
import type { PartnerProfile } from '../../../types/business';
import type { Order } from '../../../types/order';
import { formatCurrency } from '../../../utils/format';
import { tokens } from '../../../theme/tokens';

type Navigation = NativeStackNavigationProp<PartnerStackParamList & PartnerTabParamList>;

export function DashboardScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [income, setIncome] = useState(0);
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      const [profile, items, transactions] = await Promise.all([
        getPartner(user.partnerId),
        listPartnerOrders(user.partnerId),
        listPartnerFinance(user.partnerId),
      ]);
      setPartner(profile);
      setOrders(items);
      const summary = summarizeFinance(transactions);
      setIncome(summary.income);
      setBalance(summary.balance);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Dashboard mitra gagal dimuat.');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const active = orders.filter((order) => !['selesai', 'dibatalkan', 'ditolak'].includes(order.status)).length;
  const rejected = orders.filter((order) => order.status === 'ditolak').length;

  return (
    <Screen>
      <AppBar title="Dashboard Mitra" subtitle={partner?.name ?? user?.name ?? 'Mitra'} />
      {partner ? <VerificationChip status={partner.verificationStatus} /> : null}
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Ringkasan Usaha</Text>
          <Text variant="bodyMedium">Pesanan aktif: {active}</Text>
          <Text variant="bodyMedium">Ditolak: {rejected}</Text>
          <Text variant="bodyMedium">Total pesanan: {orders.length}</Text>
          <Text variant="bodyMedium">Pendapatan: {formatCurrency(income)}</Text>
          <Text variant="bodyMedium">Saldo: {formatCurrency(balance)}</Text>
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={() => navigation.navigate('PartnerOrders')}>Kelola Pesanan</Button>
      <Button onPress={() => navigation.navigate('Services')}>Kelola Layanan</Button>
      <Button onPress={() => navigation.navigate('Therapists')}>Kelola Terapis</Button>
      <Button onPress={() => navigation.navigate('PartnerSchedule')}>Kelola Jadwal</Button>
      <Button onPress={() => navigation.navigate('Finance')}>Lihat Keuangan</Button>
      <Button onPress={() => navigation.navigate('PartnerProfile')}>Profil Usaha</Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.color.surface, marginVertical: 12 },
});
