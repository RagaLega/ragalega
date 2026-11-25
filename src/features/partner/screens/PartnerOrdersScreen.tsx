import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { EmptyState } from '../../../components/EmptyState';
import { Screen } from '../../../components/Screen';
import { StatusChip } from '../../../components/StatusChip';
import { useAuth } from '../../../context/AuthContext';
import type { PartnerStackParamList, PartnerTabParamList } from '../../../navigation/types';
import { listPartnerOrders } from '../../../services/orderService';
import type { OrderStatus } from '../../../types/common';
import type { Order } from '../../../types/order';
import { formatCurrency, formatDateTime } from '../../../utils/format';

type Navigation = NativeStackNavigationProp<PartnerStackParamList & PartnerTabParamList>;
type Filter = 'semua' | 'aktif' | 'selesai';

const ACTIVE: OrderStatus[] = ['menunggu', 'diterima', 'dalam_perjalanan', 'tiba'];

export function PartnerOrdersScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>('semua');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.partnerId) {
      return;
    }
    try {
      setOrders(await listPartnerOrders(user.partnerId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Daftar pesanan mitra gagal dimuat.');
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
      return ACTIVE.includes(order.status);
    }
    if (filter === 'selesai') {
      return order.status === 'selesai';
    }
    return true;
  });

  return (
    <Screen>
      <AppBar title="Pesanan Mitra" subtitle="Kelola antrean dan status pesanan" />
      {(['semua', 'aktif', 'selesai'] as Filter[]).map((item) => (
        <Button key={item} mode={filter === item ? 'contained' : 'outlined'} onPress={() => setFilter(item)}>
          {item === 'semua' ? 'Semua' : item === 'aktif' ? 'Aktif' : 'Selesai'}
        </Button>
      ))}
      {visible.length === 0 ? (
        <EmptyState title="Tidak ada pesanan" description="Pesanan pelanggan akan muncul di sini." />
      ) : (
        visible.map((order) => (
          <Card key={order.id} style={{ marginTop: 12 }} onPress={() => navigation.navigate('PartnerOrderDetail', { orderId: order.id })}>
            <Card.Content>
              <Text variant="titleMedium">Antrean {order.queueNumber} - {order.customerName}</Text>
              <Text variant="bodyMedium">{order.serviceName}</Text>
              <Text variant="bodyMedium">{formatDateTime(`${order.date}T${order.time}:00`)}</Text>
              <Text variant="bodyMedium">{formatCurrency(order.total)}</Text>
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
