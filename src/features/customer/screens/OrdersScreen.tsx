import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { EmptyState } from '../../../components/EmptyState';
import { Screen } from '../../../components/Screen';
import { StatusChip } from '../../../components/StatusChip';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList } from '../../../navigation/types';
import { listCustomerOrders } from '../../../services/orderService';
import type { OrderStatus } from '../../../types/common';
import type { Order } from '../../../types/order';
import { formatCurrency, formatDateTime } from '../../../utils/format';

type Navigation = NativeStackNavigationProp<CustomerStackParamList>;

type Filter = 'semua' | 'aktif' | 'arsip';

const ACTIVE_STATUSES: OrderStatus[] = ['menunggu', 'diterima', 'dalam_perjalanan', 'tiba'];

export function OrdersScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>('semua');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    try {
      setOrders(await listCustomerOrders(user.uid));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Daftar pesanan gagal dimuat.');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => {
        void load();
      }, 5000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const visible = orders.filter((order) => {
    if (filter === 'aktif') {
      return ACTIVE_STATUSES.includes(order.status);
    }
    if (filter === 'arsip') {
      return order.status === 'selesai' || order.status === 'dibatalkan' || order.status === 'ditolak';
    }
    return true;
  });

  return (
    <Screen>
      <AppBar title="Pesanan Saya" subtitle="Pantau status dan riwayat pesanan" />
      {(['semua', 'aktif', 'arsip'] as Filter[]).map((item) => (
        <Button key={item} mode={filter === item ? 'contained' : 'outlined'} onPress={() => setFilter(item)}>
          {item === 'semua' ? 'Semua' : item === 'aktif' ? 'Aktif' : 'Arsip'}
        </Button>
      ))}
      {visible.length === 0 ? (
        <EmptyState
          title="Tidak ada pesanan"
          description="Pesan layanan dari usaha terverifikasi untuk mulai membuat pesanan."
        />
      ) : (
        visible.map((order) => (
          <Card key={order.id} style={{ marginTop: 12 }} onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}>
            <Card.Content>
              <Text variant="titleMedium">{order.partnerName}</Text>
              <Text variant="bodyMedium">{order.serviceName}</Text>
              <Text variant="bodyMedium">Antrean {order.queueNumber} - {formatDateTime(`${order.date}T${order.time}:00`)}</Text>
              <Text variant="bodyMedium">Total {formatCurrency(order.total)}</Text>
              <StatusChip status={order.status} />
            </Card.Content>
          </Card>
        ))
      )}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}
