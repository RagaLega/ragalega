import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { Field } from '../../../components/Field';
import { PhotoPicker, pickImage } from '../../../components/PhotoPicker';
import { Screen } from '../../../components/Screen';
import { tokens } from '../../../theme/tokens';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList } from '../../../navigation/types';
import { getCurrentCoordinates } from '../../../services/locationService';
import { createOrder, uploadPaymentProof, validateOrder } from '../../../services/orderService';
import { getPartner, getServices, getTherapists } from '../../../services/partnerService';
import type { BookingType, PaymentMethod } from '../../../types/common';
import type { PartnerProfile, ServiceItem, Therapist } from '../../../types/business';
import { formatCurrency } from '../../../utils/format';

type Navigation = NativeStackNavigationProp<CustomerStackParamList>;
type Props = NativeStackScreenProps<CustomerStackParamList, 'Booking'>;

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function buildDateOptions(): { value: string; label: string }[] {
  const today = new Date();
  return Array.from({ length: 5 }, (_, index) => {
    const current = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index);
    const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
    const friendly = `${DAY_NAMES[current.getDay()]}, ${current.getDate()} ${MONTH_NAMES[current.getMonth()]}`;
    return {
      value,
      label: index === 0 ? 'Hari Ini' : index === 1 ? 'Besok' : friendly,
    };
  });
}

const DATE_OPTIONS = buildDateOptions();

function buildTimeSlots(open?: string, close?: string): string[] {
  if (!open || !close) {
    return [];
  }
  const [openHour, openMinute] = open.split(':').map(Number);
  const [closeHour, closeMinute] = close.split(':').map(Number);
  if ([openHour, openMinute, closeHour, closeMinute].some(Number.isNaN)) {
    return [];
  }
  const end = closeHour * 60 + closeMinute;
  const slots: string[] = [];
  for (let minutes = openHour * 60 + openMinute; minutes <= end; minutes += 60) {
    slots.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
  }
  return slots;
}

const PAYMENTS: { label: string; value: PaymentMethod }[] = [
  { label: 'Tunai', value: 'tunai' },
  { label: 'Transfer', value: 'transfer' },
  { label: 'E-Wallet', value: 'ewallet' },
  { label: 'QRIS (Unggah Bukti)', value: 'qris' },
];

export function BookingScreen({ route }: Props) {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const { partnerId } = route.params;
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [serviceId, setServiceId] = useState(route.params.serviceId ?? '');
  const [bookingType, setBookingType] = useState<BookingType>(route.params.bookingType ?? 'onsite');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [therapistId, setTherapistId] = useState<string | undefined>();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tunai');
  const [proofUri, setProofUri] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [profile, items, staff] = await Promise.all([
        getPartner(partnerId),
        getServices(partnerId),
        getTherapists(partnerId),
      ]);
      const visibleServices = items.filter((item) => item.modes.includes(bookingType));
      setPartner(profile);
      setServices(visibleServices);
      setTherapists(staff);
      setServiceId((current) => {
        if (current && visibleServices.some((item) => item.id === current)) {
          return current;
        }
        return visibleServices[0]?.id ?? '';
      });
      setAddress((current) => (bookingType === 'onsite' ? profile?.address ?? '' : current));
      setCoords((current) =>
        bookingType === 'onsite' && profile
          ? { latitude: profile.latitude, longitude: profile.longitude }
          : current,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Data pemesanan gagal dimuat.');
    }
  }, [bookingType, partnerId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const selectedService = services.find((item) => item.id === serviceId);
  const selectedTherapist = therapists.find((item) => item.id === therapistId);
  const availableTimes = selectedTherapist?.availableTimes ?? buildTimeSlots(partner?.hours.open, partner?.hours.close);
  const transportFee = bookingType === 'home' ? partner?.transportFee ?? 0 : 0;
  const total = (selectedService?.price ?? 0) + transportFee;

  const useMyLocation = async () => {
    try {
      const location = await getCurrentCoordinates();
      if (!location) {
        setError('Izin lokasi ditolak. Isi alamat dan koordinat tujuan secara manual.');
        return;
      }
      setCoords(location);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Lokasi gagal diambil.');
    }
  };

  const attachProof = async () => {
    try {
      const uri = await pickImage();
      if (!uri) {
        setError('Bukti pembayaran tidak dipilih atau izin galeri ditolak.');
        return;
      }
      setProofUri(uri);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Bukti pembayaran gagal dipilih.');
    }
  };

  const submit = async () => {
    setError('');
    if (!user) {
      setError('Sesi pelanggan tidak ditemukan. Silakan masuk kembali.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      setError('Tanggal gunakan format YYYY-MM-DD dan jam gunakan format HH:mm.');
      return;
    }
    if (!coords) {
      setError('Lokasi tujuan wajib tersedia.');
      return;
    }
    setBusy(true);
    try {
      const draft = {
        customerId: user.uid,
        customerName: user.name,
        customerPhone: user.phone,
        customerAddress: address,
        customerLatitude: coords.latitude,
        customerLongitude: coords.longitude,
        partnerId,
        serviceId,
        bookingType,
        date,
        time,
        therapistId,
        paymentMethod,
      };
      const validationMessage = await validateOrder(draft);
      if (validationMessage) {
        setError(validationMessage);
        return;
      }
      const order = await createOrder(draft);
      if (proofUri) {
        await uploadPaymentProof(order.id, proofUri, `Pembayaran ${paymentMethod}`).catch(() => undefined);
      }
      navigation.navigate('OrderDetail', { orderId: order.id });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pesanan gagal dibuat.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppBar
        title="Pesan Layanan"
        subtitle={partner?.name ?? 'Memuat usaha'}
        onClose={() => navigation.goBack()}
        closeConfirmTitle="Batalkan pemesanan?"
        closeConfirmMessage="Jadwal, alamat, dan bukti pembayaran yang belum dikirim akan hilang."
      />
      <Text variant="labelLarge" style={styles.label}>Jenis Pesanan</Text>
      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[styles.typeCard, bookingType === 'onsite' ? styles.typeCardActive : null]}
          onPress={() => {
            setBookingType('onsite');
            setTime('');
          }}
        >
          <MaterialCommunityIcons
            name="store"
            size={18}
            color={bookingType === 'onsite' ? tokens.color.surface : tokens.color.primary}
          />
          <Text style={[styles.typeLabel, bookingType === 'onsite' ? styles.typeLabelActive : null]}>On-site</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeCard, bookingType === 'home' ? styles.typeCardActive : null]}
          onPress={() => {
            setBookingType('home');
            setAddress('');
            setCoords(null);
            setTime('');
          }}
        >
          <MaterialCommunityIcons
            name="home-heart"
            size={18}
            color={bookingType === 'home' ? tokens.color.surface : tokens.color.primary}
          />
          <Text style={[styles.typeLabel, bookingType === 'home' ? styles.typeLabelActive : null]}>Home Service</Text>
        </TouchableOpacity>
      </View>
      <Text variant="labelLarge" style={styles.label}>Layanan</Text>
      {services.length === 0 ? <Text variant="bodyMedium">Tidak ada layanan untuk jenis ini.</Text> : null}
      {services.map((service) => (
        <Button
          key={service.id}
          mode={serviceId === service.id ? 'contained' : 'outlined'}
          onPress={() => setServiceId(service.id)}
          style={styles.inline}
        >
          {service.name}
        </Button>
      ))}
      <Text variant="labelLarge" style={styles.label}>Tanggal Kunjungan</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
        {DATE_OPTIONS.map((option) => {
          const active = date === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[styles.slotChip, active ? styles.slotChipActive : null]}
              onPress={() => setDate(option.value)}
            >
              <Text style={[styles.slotText, active ? styles.slotTextActive : null]}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <Text variant="labelLarge" style={styles.label}>Jadwal Tersedia</Text>
      <Text variant="bodyMedium" style={styles.muted}>
        {selectedTherapist
          ? `${selectedTherapist.name}: ${selectedTherapist.availableDays.join(', ')} - ${selectedTherapist.availableTimes.join(', ')}`
          : `${partner?.hours.days.join(', ') ?? '-'} - ${partner?.hours.open ?? '-'} - ${partner?.hours.close ?? '-'}`}
      </Text>
      <View style={styles.slotRow}>
        {availableTimes.map((slot) => {
          const active = time === slot;
          return (
            <TouchableOpacity
              key={slot}
              style={[styles.slotChip, active ? styles.slotChipActive : null]}
              onPress={() => setTime(slot)}
            >
              <Text style={[styles.slotText, active ? styles.slotTextActive : null]}>{slot}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text variant="labelMedium" style={styles.muted}>Opsi lanjutan: tanggal kustom bila tidak ada dalam pilihan.</Text>
      <Field label="Tanggal kustom (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <Field label="Alamat Tujuan" value={address} onChangeText={setAddress} multiline numberOfLines={2} />
      <Button onPress={useMyLocation}>Gunakan Lokasi Pelanggan</Button>
      <Text variant="bodyMedium" style={styles.muted}>
        {coords ? `Koordinat: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : 'Koordinat belum tersedia'}
      </Text>
      <Text variant="labelLarge" style={styles.label}>Terapis (opsional)</Text>
      <Button mode={therapistId ? 'outlined' : 'contained'} onPress={() => setTherapistId(undefined)} style={styles.inline}>
        Otomatis
      </Button>
      {therapists.map((therapist) => (
        <Button
          key={therapist.id}
          mode={therapistId === therapist.id ? 'contained' : 'outlined'}
          onPress={() => setTherapistId(therapist.id)}
          style={styles.inline}
        >
          {therapist.name}
        </Button>
      ))}
      <Text variant="labelLarge" style={styles.label}>Metode Pembayaran</Text>
      {PAYMENTS.map((item) => (
        <Button
          key={item.value}
          mode={paymentMethod === item.value ? 'contained' : 'outlined'}
          onPress={() => setPaymentMethod(item.value)}
          style={styles.inline}
        >
          {item.label}
        </Button>
      ))}
      {paymentMethod !== 'tunai' ? (
        <>
          <PhotoPicker label="Bukti Pembayaran" value={proofUri} onChange={setProofUri} />
          <Button onPress={attachProof}>Pilih dari Galeri</Button>
          <Text variant="bodyMedium" style={styles.muted}>
            Bukti opsional saat membuat pesanan dan dapat diunggah dari detail pesanan setelahnya.
          </Text>
        </>
      ) : null}
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleSmall">Ringkasan</Text>
          <Text variant="bodyMedium">Layanan: {selectedService?.name ?? '-'}</Text>
          <Text variant="bodyMedium">Biaya layanan: {formatCurrency(selectedService?.price ?? 0)}</Text>
          <Text variant="bodyMedium">Biaya transportasi: {formatCurrency(transportFee)}</Text>
          {paymentMethod !== 'tunai' ? (
            <Text variant="bodyMedium">
              Rekening: {partner?.bankName || '-'} - {partner?.bankAccountNumber || '-'} ({partner?.bankAccountName || '-'})
            </Text>
          ) : null}
          <Text variant="titleMedium">Total: {formatCurrency(total)}</Text>
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={submit} loading={busy} disabled={busy}>
        Buat Pesanan
      </Button>
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, marginBottom: 12, backgroundColor: tokens.color.surface },
  label: { marginTop: 12, marginBottom: 4 },
  inline: { alignSelf: 'flex-start', marginRight: 8 },
  muted: { color: tokens.color.textMuted, fontSize: 13, lineHeight: 18, marginBottom: 8 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  typeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.color.primary,
    backgroundColor: tokens.color.surface,
  },
  typeCardActive: { backgroundColor: tokens.color.primary },
  typeLabel: { color: tokens.color.primary, fontSize: 13, fontWeight: '600' },
  typeLabelActive: { color: tokens.color.surface },
  dateRow: { gap: 8, paddingVertical: 4 },
  slotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: tokens.color.primary,
    backgroundColor: tokens.color.surface,
  },
  slotChipActive: { backgroundColor: tokens.color.primary },
  slotText: { color: tokens.color.primary, fontSize: 13, fontWeight: '600' },
  slotTextActive: { color: tokens.color.surface },
});
