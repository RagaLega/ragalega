import { useCallback, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { PhotoPicker, pickImage } from '../../../components/PhotoPicker';
import { Screen } from '../../../components/Screen';
import { StatusChip } from '../../../components/StatusChip';
import type { CustomerStackParamList } from '../../../navigation/types';
import { getOrder, updateOrderStatus, uploadPaymentProof } from '../../../services/orderService';
import { hasReviewedOrder } from '../../../services/reviewService';
import type { Order } from '../../../types/order';
import { formatCurrency, formatDateTime } from '../../../utils/format';
import { tokens } from '../../../theme/tokens';

type Navigation = NativeStackNavigationProp<CustomerStackParamList>;
type Props = NativeStackScreenProps<CustomerStackParamList, 'OrderDetail'>;

export function OrderDetailScreen({ route }: Props) {
  const navigation = useNavigation<Navigation>();
  const { orderId } = route.params;
  const [order, setOrder] = useState<Order | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [proofUri, setProofUri] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [item, hasReview] = await Promise.all([getOrder(orderId), hasReviewedOrder(orderId)]);
      setOrder(item);
      setReviewed(hasReview);
      setProofUri((current) => current ?? item?.paymentProof?.uri);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Detail pesanan gagal dimuat.');
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => {
        void load();
      }, 5000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const cancel = () => {
    Alert.alert('Batalkan pesanan?', 'Pesanan yang dibatalkan tidak dapat dikembalikan.', [
      { text: 'Tidak' },
      {
        text: 'Batalkan Pesanan',
        onPress: async () => {
          setBusy(true);
          try {
            await updateOrderStatus(orderId, 'dibatalkan', { reason: 'Dibatalkan pelanggan' });
            await load();
          } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Pembatalan gagal.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const saveProof = async () => {
    const uri = proofUri ?? (await pickImage());
    if (!uri) {
      setError('Pilih bukti pembayaran terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      await uploadPaymentProof(orderId, uri, 'Bukti pembayaran pelanggan');
      setProofUri(uri);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unggah bukti gagal.');
    } finally {
      setBusy(false);
    }
  };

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
      <AppBar title={`Pesanan ${order.queueNumber}`} subtitle={order.partnerName} />
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">{order.serviceName}</Text>
          <Text variant="bodyMedium">{formatDateTime(`${order.date}T${order.time}:00`)}</Text>
          <Text variant="bodyMedium">{order.bookingType === 'home' ? 'Home Service' : 'On-site'}</Text>
          <Text variant="bodyMedium">{order.customerAddress}</Text>
          <Text variant="bodyMedium">Terapis: {order.therapistName ?? 'Menunggu penugasan'}</Text>
          <Text variant="bodyMedium">Metode: {order.paymentMethod}</Text>
          <Text variant="bodyMedium">Layanan: {formatCurrency(order.servicePrice)}</Text>
          <Text variant="bodyMedium">Transportasi: {formatCurrency(order.transportFee)}</Text>
          <Text variant="titleMedium">Total {formatCurrency(order.total)}</Text>
          <StatusChip status={order.status} />
          {order.rejectionReason ? <Text variant="bodyMedium">{order.rejectionReason}</Text> : null}
        </Card.Content>
      </Card>
      {order.bookingType === 'home' && !['selesai', 'dibatalkan'].includes(order.status) ? (
        <Button mode="contained" onPress={() => navigation.navigate('Tracking', { orderId })}>
          Lihat Pelacakan
        </Button>
      ) : null}
      {order.paymentMethod !== 'tunai' ? (
        <>
          <PhotoPicker label="Bukti Pembayaran" value={proofUri} onChange={setProofUri} />
          <Button onPress={saveProof} loading={busy} disabled={busy}>
            Simpan Bukti Pembayaran
          </Button>
        </>
      ) : null}
      <Button
        onPress={() =>
          navigation.navigate('Booking', {
            partnerId: order.partnerId,
            serviceId: order.serviceId,
            bookingType: order.bookingType,
          })
        }
      >
        Pesan Ulang
      </Button>
      {order.status === 'selesai' ? (
        <Button
          mode="contained"
          disabled={reviewed}
          onPress={() => navigation.navigate('Review', { orderId })}
        >
          {reviewed ? 'Sudah Diulas' : 'Beri Ulasan'}
        </Button>
      ) : null}
      {['menunggu', 'diterima'].includes(order.status) ? (
        <Button onPress={cancel} loading={busy} disabled={busy}>
          Batalkan Pesanan
        </Button>
      ) : null}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { marginBottom: 12, backgroundColor: tokens.color.surface } });
