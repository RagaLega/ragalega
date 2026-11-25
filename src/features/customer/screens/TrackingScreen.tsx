import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import MapView, { Marker } from 'react-native-maps';
import { AppBar } from '../../../components/AppBar';
import { Screen } from '../../../components/Screen';
import type { CustomerStackParamList } from '../../../navigation/types';
import { tokens } from '../../../theme/tokens';
import { distanceToCustomer, getOrder } from '../../../services/orderService';
import type { Order } from '../../../types/order';
import { formatDateTime } from '../../../utils/format';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Tracking'>;

const TERMINAL_STATUSES = ['selesai', 'dibatalkan', 'ditolak'];

export function TrackingScreen({ route }: Props) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [stopRefresh, setStopRefresh] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const nextOrder = await getOrder(orderId);
      setOrder(nextOrder);
      if (!nextOrder || TERMINAL_STATUSES.includes(nextOrder.status)) {
        setStopRefresh(true);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pelacakan gagal dimuat.');
      setStopRefresh(true);
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      setStopRefresh(false);
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    if (stopRefresh) {
      return undefined;
    }
    const timer = setInterval(() => {
      void refresh();
    }, 10000);
    return () => clearInterval(timer);
  }, [refresh, stopRefresh]);

  if (!order) {
    return (
      <Screen>
        <AppBar title="Pelacakan" />
        <Text variant="bodyMedium">Pesanan tidak ditemukan.</Text>
        <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
          {error}
        </Snackbar>
      </Screen>
    );
  }

  const distance = distanceToCustomer(order);
  const showMap = Boolean(order.tracking);

  return (
    <Screen>
      <AppBar title="Pelacakan Terapis" subtitle={`Pesanan ${order.queueNumber} - ${order.partnerName}`} />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="bodyMedium">Status: {order.status}</Text>
          <Text variant="bodyMedium">Jadwal: {formatDateTime(`${order.date}T${order.time}:00`)}</Text>
          <Text variant="bodyMedium">Terapis: {order.therapistName ?? 'Menunggu penugasan'}</Text>
          <Text variant="bodyMedium">ETA: {order.etaMinutes ? `${order.etaMinutes} menit` : 'Belum tersedia'}</Text>
          <Text variant="bodyMedium">Jarak: {distance !== null ? `${distance.toFixed(1)} km` : 'Belum tersedia'}</Text>
          {order.tracking ? (
            <Text variant="bodyMedium">Diperbarui {formatDateTime(order.tracking.updatedAt)}</Text>
          ) : (
            <Text variant="bodyMedium">Mitra belum membagikan lokasi.</Text>
          )}
        </Card.Content>
      </Card>
      {showMap && order.tracking ? (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: order.tracking.latitude,
            longitude: order.tracking.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          <Marker
            coordinate={{ latitude: order.tracking.latitude, longitude: order.tracking.longitude }}
            title="Posisi Terapis"
          />
          <Marker
            coordinate={{ latitude: order.customerLatitude, longitude: order.customerLongitude }}
            title="Lokasi Pelanggan"
          />
        </MapView>
      ) : (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="bodyMedium">
              Peta akan tampil ketika mitra membagikan lokasi terapis. Pastikan izin lokasi diberikan.
            </Text>
            {order.tracking ? (
              <Text variant="bodyMedium">
                Terapis: {order.tracking.latitude.toFixed(5)}, {order.tracking.longitude.toFixed(5)}
              </Text>
            ) : null}
            <Text variant="bodyMedium">
              Pelanggan: {order.customerLatitude.toFixed(5)}, {order.customerLongitude.toFixed(5)}
            </Text>
          </Card.Content>
        </Card>
      )}
      <Button mode="contained" onPress={refresh}>Perbarui Sekarang</Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, backgroundColor: tokens.color.surface },
  map: { height: 320, borderRadius: 12, marginBottom: 12 },
});
