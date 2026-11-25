import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chip, Divider, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { EmptyState } from '../../../components/EmptyState';
import { SafeImage } from '../../../components/SafeImage';
import { Screen } from '../../../components/Screen';
import { tokens } from '../../../theme/tokens';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList } from '../../../navigation/types';
import { getPartner, getServices, getTherapists } from '../../../services/partnerService';
import { averageRating, listPartnerReviews } from '../../../services/reviewService';
import type { PartnerProfile, Review, ServiceItem, Therapist } from '../../../types/business';
import { formatCurrency } from '../../../utils/format';

type Navigation = NativeStackNavigationProp<CustomerStackParamList>;
type Props = NativeStackScreenProps<CustomerStackParamList, 'PartnerDetail'>;

const MODE_LABELS: Record<'onsite' | 'home', string> = {
  onsite: 'On-site',
  home: 'Home Service',
};

export function PartnerDetailScreen({ route }: Props) {
  const navigation = useNavigation<Navigation>();
  const { partnerId } = route.params;
  const { user, toggleFavorite, refreshUser } = useAuth();
  const [partner, setPartner] = useState<PartnerProfile | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [profile, items, staff, feedback] = await Promise.all([
        getPartner(partnerId),
        getServices(partnerId),
        getTherapists(partnerId),
        listPartnerReviews(partnerId),
      ]);
      setPartner(profile);
      setServices(items);
      setTherapists(staff);
      setReviews(feedback);
      setRating(await averageRating(partnerId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Detail usaha gagal dimuat.');
    }
  }, [partnerId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!partner) {
    return (
      <Screen>
        <EmptyState title="Usaha tidak ditemukan" description="Data usaha belum tersedia atau sudah dihapus." />
        <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
          {error}
        </Snackbar>
      </Screen>
    );
  }

  const favorite = user?.favoritePartnerIds.includes(partner.id) ?? false;

  const toggle = async () => {
    await toggleFavorite(partner.id);
    await refreshUser();
  };

  return (
    <Screen>
      <AppBar title={partner.name} subtitle={partner.address} />
      {partner.photoUri ? (
        <Card.Cover source={{ uri: partner.photoUri }} style={styles.cover} />
      ) : null}
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleSmall">Tentang Usaha</Text>
          <Text variant="bodyMedium" style={styles.muted}>{partner.description}</Text>
          <Text variant="bodyMedium" style={styles.muted}>
            Kategori {partner.category} - {reviews.length > 0 ? `Rating ${rating.toFixed(1)} / 5` : 'Belum ada rating'}
          </Text>
          <Text variant="bodyMedium" style={styles.muted}>
            Jam {partner.hours.open} - {partner.hours.close}: {partner.hours.days.join(', ')}
          </Text>
          <Text variant="bodyMedium" style={styles.muted}>
            Koordinat {partner.latitude.toFixed(5)}, {partner.longitude.toFixed(5)}
          </Text>
          <Text variant="bodyMedium" style={styles.muted}>
            Layanan: {partner.serviceModes.join(', ')}
            {partner.serviceModes.includes('home') ? ` (radius ${partner.homeServiceRadiusKm} km)` : ''}
          </Text>
        </Card.Content>
        <Card.Actions>
          <Button onPress={toggle}>{favorite ? 'Hapus Favorit' : 'Simpan Favorit'}</Button>
          <Button mode="contained" onPress={() => navigation.navigate('Booking', { partnerId: partner.id })}>
            Pesan Layanan
          </Button>
        </Card.Actions>
      </Card>
      <Text variant="titleMedium" style={styles.section}>Daftar Layanan</Text>
      {services.length === 0 ? <Text variant="bodyMedium">Belum ada layanan.</Text> : null}
      {services.map((service) => (
        <Card key={service.id} style={styles.serviceCard}>
          <SafeImage uri={service.photoUri} label={service.name} style={styles.serviceCover} />
          <Card.Content>
            <View style={styles.badgeRow}>
              <Chip icon="clock-outline" mode="outlined" style={styles.chip} textStyle={styles.chipText}>
                {service.durationMinutes} Menit
              </Chip>
              {service.modes.map((mode) => (
                <Chip key={mode} mode="outlined" style={styles.chip} textStyle={styles.chipText}>
                  {MODE_LABELS[mode]}
                </Chip>
              ))}
            </View>
            <Text variant="titleMedium" style={styles.serviceTitle}>{service.name}</Text>
            <Text variant="bodySmall" style={styles.muted} numberOfLines={2}>
              {service.description}
            </Text>
            <Text variant="headlineSmall" style={styles.price}>{formatCurrency(service.price)}</Text>
          </Card.Content>
          <Card.Actions>
            <Button
              mode="contained"
              style={styles.selectButton}
              onPress={() => navigation.navigate('Booking', { partnerId: partner.id, serviceId: service.id })}
            >
              Pilih Layanan
            </Button>
          </Card.Actions>
        </Card>
      ))}
      <Text variant="titleMedium" style={styles.section}>Terapis</Text>
      {therapists.length === 0 ? <Text variant="bodyMedium">Belum ada terapis terdaftar.</Text> : null}
      {therapists.map((therapist) => (
        <Card key={therapist.id} style={styles.card}>
          <Card.Content>
            <Text variant="titleSmall">{therapist.name}</Text>
            <Text variant="bodyMedium">{therapist.specialization}</Text>
            <Text variant="bodyMedium" style={styles.muted}>
              {therapist.availableDays.join(', ')} - {therapist.availableTimes.join(', ')}
            </Text>
          </Card.Content>
        </Card>
      ))}
      <Text variant="titleMedium" style={styles.section}>Ulasan Pelanggan</Text>
      {reviews.length === 0 ? <Text variant="bodyMedium">Belum ada ulasan.</Text> : null}
      {reviews.map((review) => (
        <Card key={review.id} style={styles.card}>
          <Card.Content>
            <Text variant="titleSmall">{review.customerName} - {review.rating}/5</Text>
            <Text variant="bodyMedium">{review.comment}</Text>
          </Card.Content>
        </Card>
      ))}
      <Divider />
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, backgroundColor: tokens.color.surface },
  cover: { height: 160, borderRadius: 12, marginBottom: 12 },
  section: { marginTop: 8, marginBottom: 8 },
  muted: { color: tokens.color.textMuted, fontSize: 13, lineHeight: 18, marginTop: 4 },
  serviceCard: { marginBottom: 16, backgroundColor: tokens.color.surface, borderRadius: 16, overflow: 'hidden' },
  serviceCover: { height: 120, borderRadius: 12, marginHorizontal: 12, marginTop: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { backgroundColor: tokens.color.surfaceMuted, borderColor: tokens.color.border, height: 28 },
  chipText: { fontSize: 11, color: tokens.color.textMuted },
  serviceTitle: { fontWeight: '700', marginTop: 4 },
  price: { color: tokens.color.primaryDark, fontWeight: '700', marginTop: 10 },
  selectButton: { borderRadius: tokens.radius.pill },
});
