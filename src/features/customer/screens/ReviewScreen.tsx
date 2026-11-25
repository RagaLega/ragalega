import { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { Screen } from '../../../components/Screen';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList } from '../../../navigation/types';
import { getOrder } from '../../../services/orderService';
import { addReview, hasReviewedOrder } from '../../../services/reviewService';

type Navigation = NativeStackNavigationProp<CustomerStackParamList>;
type Props = NativeStackScreenProps<CustomerStackParamList, 'Review'>;

export function ReviewScreen({ route }: Props) {
  const navigation = useNavigation<Navigation>();
  const { orderId } = route.params;
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getOrder(orderId), hasReviewedOrder(orderId)])
      .then(([order, hasReview]) => {
        if (!active) {
          return;
        }
        setReviewed(hasReview);
        if (hasReview) {
          setError('Pesanan ini sudah memiliki ulasan.');
          return;
        }
        if (!order || order.status !== 'selesai' || order.customerId !== user?.uid) {
          setError('Pesanan tidak memenuhi syarat untuk diberi ulasan.');
        }
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Data pesanan gagal dimuat.');
        }
      });
    return () => {
      active = false;
    };
  }, [orderId, user?.uid]);

  const submit = async () => {
    setError('');
    if (!user) {
      setError('Sesi pelanggan tidak ditemukan.');
      return;
    }
    if (reviewed) {
      setError('Pesanan ini sudah memiliki ulasan.');
      return;
    }
    if (!comment.trim()) {
      setError('Tulis ulasan terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const order = await getOrder(orderId);
      if (!order || order.status !== 'selesai' || order.customerId !== user.uid) {
        throw new Error('Pesanan tidak memenuhi syarat untuk diberi ulasan.');
      }
      if (await hasReviewedOrder(orderId)) {
        throw new Error('Pesanan ini sudah memiliki ulasan.');
      }
      await addReview({
        partnerId: order.partnerId,
        orderId,
        customerId: user.uid,
        customerName: user.name,
        rating,
        comment: comment.trim(),
      });
      navigation.goBack();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Ulasan gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppBar
        title="Beri Ulasan"
        subtitle="Bagikan pengalaman layanan Anda"
        onClose={() => navigation.goBack()}
        closeConfirmTitle="Batalkan ulasan?"
        closeConfirmMessage="Ulasan yang belum dikirim akan hilang."
      />
      <Text variant="labelLarge">Rating</Text>
      {[1, 2, 3, 4, 5].map((value) => (
        <Button
          key={value}
          mode={rating === value ? 'contained' : 'outlined'}
          onPress={() => setRating(value)}
        >
          {value} dari 5
        </Button>
      ))}
      <Field label="Ulasan" value={comment} onChangeText={setComment} multiline numberOfLines={4} />
      <Button mode="contained" onPress={submit} loading={busy} disabled={busy || reviewed}>
        Simpan Ulasan
      </Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}
