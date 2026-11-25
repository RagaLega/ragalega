import { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { StatusChip } from '../../../components/StatusChip';
import type { PartnerStackParamList } from '../../../navigation/types';
import { getCurrentCoordinates, watchCoordinates } from '../../../services/locationService';
import { getOrder, updateOrderStatus, updateTracking } from '../../../services/orderService';
import { getTherapists } from '../../../services/partnerService';
import type { OrderStatus } from '../../../types/common';
import type { Order } from '../../../types/order';
import { formatCurrency, formatDateTime } from '../../../utils/format';
import { tokens } from '../../../theme/tokens';

type Props = NativeStackScreenProps<PartnerStackParamList, 'PartnerOrderDetail'>;

export function PartnerOrderDetailScreen({ route }: Props) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<Order | null>(null);
  const [therapistIds, setTherapistIds] = useState<string[]>([]);
  const [therapists, setTherapists] = useState<{ id: string; name: string }[]>([]);
  const [rejectionReason, setRejectionReason] = useState('');
  const [eta, setEta] = useState('15');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const item = await getOrder(orderId);
      setOrder(item);
      if (item) {
        const staff = await getTherapists(item.partnerId);
        setTherapists(staff.map((therapist) => ({ id: therapist.id, name: therapist.name })));
        setTherapistIds((current) => (item.therapistId ? [item.therapistId] : current));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Detail pesanan gagal dimuat.');
    }
  }, [orderId]);

  const changeStatus = async (status: OrderStatus, reason?: string) => {
    setBusy(true);
    setError('');
    try {
      await updateOrderStatus(orderId, status, { therapistId: therapistIds[0], reason });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Status gagal diperbarui.');
    } finally {
      setBusy(false);
    }
  };

  const shareLocation = async () => {
    setBusy(true);
    setError('');
    try {
      const coords = await getCurrentCoordinates();
      if (!coords) {
        setError('Izin lokasi ditolak.');
        return;
      }
      const updated = await updateTracking(orderId, coords, Number(eta) || undefined);
      setOrder(updated ?? order);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Lokasi gagal dibagikan.');
    } finally {
      setBusy(false);
    }
  };

  const toggleTherapist = (id: string) => {
    setTherapistIds((current) => (current.includes(id) ? [] : [id]));
  };

  useEffect(() => {
    if (order?.bookingType !== 'home' || order.status !== 'dalam_perjalanan') {
      return undefined;
    }
    let active = true;
    let stopWatching: (() => void) | undefined;
    const start = async () => {
      stopWatching = await watchCoordinates(async (coordinates) => {
        if (!active) {
          return;
        }
        try {
          await updateTracking(orderId, coordinates, Number(eta) || undefined);
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : 'Pelacakan otomatis gagal.');
        }
      });
    };
    void start();
    return () => {
      active = false;
      stopWatching?.();
    };
  }, [eta, order?.bookingType, order?.status, orderId]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => {
        void load();
      }, 5000);
      return () => clearInterval(timer);
    }, [load]),
  );

  if (!order) {
    return (
      <Screen>
        <AppBar title="Detail Pesanan" />
        <Text variant="bodyMedium">Pesanan tidak ditemukan.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppBar title={`Pesanan ${order.queueNumber}`} subtitle={order.customerName} />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">{order.serviceName}</Text>
          <Text variant="bodyMedium">{order.bookingType === 'home' ? 'Home Service' : 'On-site'}</Text>
          <Text variant="bodyMedium">{order.customerAddress}</Text>
          <Text variant="bodyMedium">{order.customerPhone}</Text>
          <Text variant="bodyMedium">{formatDateTime(`${order.date}T${order.time}:00`)}</Text>
          <Text variant="bodyMedium">Metode: {order.paymentMethod}</Text>
          <Text variant="titleMedium">Total {formatCurrency(order.total)}</Text>
          <StatusChip status={order.status} />
          {order.rejectionReason ? <Text variant="bodyMedium">{order.rejectionReason}</Text> : null}
        </Card.Content>
      </Card>
      {order.paymentProof?.uri ? (
        <Image source={{ uri: order.paymentProof.uri }} style={styles.proof} />
      ) : null}
      <Text variant="labelLarge">Penugasan Terapis</Text>
      {therapists.map((therapist) => (
        <Button
          key={therapist.id}
          mode={therapistIds.includes(therapist.id) ? 'contained' : 'outlined'}
          onPress={() => toggleTherapist(therapist.id)}
        >
          {therapist.name}
        </Button>
      ))}
      {order.status === 'menunggu' ? (
        <>
          <Button mode="contained" loading={busy} onPress={() => changeStatus('diterima')}>Terima Pesanan</Button>
          <Field label="Alasan Penolakan" value={rejectionReason} onChangeText={setRejectionReason} />
          <Button loading={busy} onPress={() => changeStatus('ditolak', rejectionReason)}>Tolak Pesanan</Button>
        </>
      ) : null}
      {order.status === 'diterima' ? (
        <Button mode="contained" loading={busy} onPress={() => changeStatus('dalam_perjalanan')}>Mulai Perjalanan</Button>
      ) : null}
      {order.status === 'dalam_perjalanan' ? (
        <Button mode="contained" loading={busy} onPress={() => changeStatus('tiba')}>Tandai Tiba</Button>
      ) : null}
      {order.status === 'tiba' ? (
        <Button mode="contained" loading={busy} onPress={() => changeStatus('selesai')}>Selesaikan Pesanan</Button>
      ) : null}
      {order.bookingType === 'home' && !['selesai', 'dibatalkan', 'ditolak'].includes(order.status) ? (
        <>
          <Field label="ETA (menit)" value={eta} onChangeText={setEta} keyboardType="numeric" />
          <Button onPress={shareLocation} loading={busy} disabled={busy}>Bagikan Lokasi Terapis</Button>
          {order.tracking ? (
            <Text variant="bodyMedium">Lokasi terakhir: {order.tracking.latitude.toFixed(5)}, {order.tracking.longitude.toFixed(5)}</Text>
          ) : null}
        </>
      ) : null}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.color.surface, marginBottom: 12 },
  proof: { height: 180, borderRadius: 12, marginBottom: 12 },
});
