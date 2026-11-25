import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Checkbox, Snackbar, Text, TextInput } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { EmptyState } from '../../../components/EmptyState';
import { Screen } from '../../../components/Screen';
import { tokens } from '../../../theme/tokens';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList, CustomerTabParamList } from '../../../navigation/types';
import { getServices, listPartners } from '../../../services/partnerService';
import { listPartnerReviews } from '../../../services/reviewService';
import { getCurrentCoordinates } from '../../../services/locationService';
import type { ServiceCategory } from '../../../types/common';
import type { PartnerProfile } from '../../../types/business';
import { distanceKm } from '../../../utils/geo';
import { formatCurrency } from '../../../utils/format';

type Navigation = NativeStackNavigationProp<CustomerStackParamList & CustomerTabParamList>;
type Props = NativeStackScreenProps<CustomerTabParamList, 'Search'>;

interface Result {
  partner: PartnerProfile;
  rating: number;
  reviewCount: number;
  startingPrice: number;
  distance: number | null;
}

const CATEGORIES: { label: string; value: ServiceCategory | 'semua' }[] = [
  { label: 'Semua', value: 'semua' },
  { label: 'Spa', value: 'spa' },
  { label: 'Refleksi', value: 'refleksi' },
  { label: 'Pijat', value: 'pijat' },
];

export function SearchScreen({ route }: Props) {
  const navigation = useNavigation<Navigation>();
  const { user, toggleFavorite, refreshUser } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ServiceCategory | 'semua'>(route.params?.category ?? 'semua');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxDistance, setMaxDistance] = useState('');
  const [homeOnly, setHomeOnly] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const partners = await listPartners({
        query: query.trim() || undefined,
        category,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        minRating: minRating ? Number(minRating) : undefined,
        userLocation: coords ?? undefined,
        maxDistanceKm: maxDistance ? Number(maxDistance) : undefined,
      });
      const rows = await Promise.all(
        partners.map(async (partner) => {
          const [services, reviews] = await Promise.all([
            getServices(partner.id),
            listPartnerReviews(partner.id),
          ]);
          const distance = coords
            ? distanceKm(coords.latitude, coords.longitude, partner.latitude, partner.longitude)
            : null;
          return {
            partner,
            rating: reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0,
            reviewCount: reviews.length,
            startingPrice: services.length > 0 ? Math.min(...services.map((item) => item.price)) : 0,
            distance,
          };
        }),
      );
      const filtered = homeOnly
        ? rows.filter((row) => row.partner.serviceModes.includes('home'))
        : rows;
      const distanceFiltered = maxDistance && coords
        ? filtered.filter((row) => row.distance !== null && row.distance <= Number(maxDistance))
        : filtered;
      const sorted = coords
        ? [...distanceFiltered].sort((left, right) => (left.distance ?? Infinity) - (right.distance ?? Infinity))
        : distanceFiltered;
      setResults(sorted);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Pencarian gagal dimuat.');
    } finally {
      setBusy(false);
    }
  }, [category, coords, homeOnly, maxDistance, maxPrice, minPrice, minRating, query]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const useLocation = async () => {
    const location = await getCurrentCoordinates();
    if (!location) {
      setError('Izin lokasi ditolak. Hasil tetap ditampilkan tanpa jarak.');
      return;
    }
    setError('');
    setCoords(location);
  };

  const toggle = async (partnerId: string) => {
    await toggleFavorite(partnerId);
    await refreshUser();
  };

  return (
    <Screen>
      <AppBar title="Cari Layanan" subtitle="Filter usaha sesuai kebutuhan Anda" action={<Button onPress={load} loading={busy}>Cari</Button>} />
      <TextInput label="Nama usaha, layanan, atau lokasi" value={query} onChangeText={setQuery} mode="outlined" />
      <Text variant="labelLarge" style={styles.label}>Kategori</Text>
      {CATEGORIES.map((item) => (
        <Button
          key={item.value}
          mode={category === item.value ? 'contained' : 'outlined'}
          onPress={() => setCategory(item.value)}
          style={styles.inline}
        >
          {item.label}
        </Button>
      ))}
      <TextInput label="Harga minimum" value={minPrice} onChangeText={setMinPrice} keyboardType="numeric" mode="outlined" />
      <TextInput label="Harga maksimum" value={maxPrice} onChangeText={setMaxPrice} keyboardType="numeric" mode="outlined" />
      <TextInput label="Rating minimum" value={minRating} onChangeText={setMinRating} keyboardType="numeric" mode="outlined" />
      <TextInput label="Radius maksimum (km)" value={maxDistance} onChangeText={setMaxDistance} keyboardType="numeric" mode="outlined" />
      <Checkbox.Item label="Hanya Home Service" status={homeOnly ? 'checked' : 'unchecked'} onPress={() => setHomeOnly(!homeOnly)} />
      <Button onPress={useLocation}>Gunakan Lokasi Saat Ini</Button>
      <Button mode="contained" onPress={load} loading={busy} style={styles.searchButton}>
        Terapkan Filter
      </Button>
      <Text variant="titleMedium" style={styles.section}>Hasil: {results.length}</Text>
      {results.length === 0 ? (
        <EmptyState
          title="Tidak ada hasil"
          description="Ubah kata kunci atau longgarkan filter pencarian."
        />
      ) : (
        results.map((row) => (
          <Card key={row.partner.id} style={styles.card}>
            {row.partner.photoUri ? <Card.Cover source={{ uri: row.partner.photoUri }} style={styles.cover} /> : null}
            <Card.Content>
              <Text variant="titleMedium">{row.partner.name}</Text>
              <Text variant="bodyMedium" style={styles.muted}>{row.partner.address}</Text>
              <Text variant="bodyMedium" style={styles.muted}>
                {row.reviewCount > 0 ? `Rating ${row.rating.toFixed(1)} / 5` : 'Belum ada rating'}
                {row.startingPrice > 0 ? ` - Mulai ${formatCurrency(row.startingPrice)}` : ''}
                {row.distance !== null ? ` - ${row.distance.toFixed(1)} km` : ''}
              </Text>
            </Card.Content>
            <Card.Actions>
              <Button onPress={() => toggle(row.partner.id)}>
                {user?.favoritePartnerIds.includes(row.partner.id) ? 'Hapus Favorit' : 'Simpan Favorit'}
              </Button>
              <Button mode="contained" onPress={() => navigation.navigate('PartnerDetail', { partnerId: row.partner.id })}>
                Lihat Detail
              </Button>
            </Card.Actions>
          </Card>
        ))
      )}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, backgroundColor: tokens.color.surface },
  cover: { height: 130 },
  label: { marginTop: 12, marginBottom: 4 },
  inline: { alignSelf: 'flex-start', marginRight: 8 },
  section: { marginTop: 12, marginBottom: 8 },
  muted: { color: tokens.color.textMuted, fontSize: 13, lineHeight: 18, marginTop: 4 },
  searchButton: { marginTop: 8, marginBottom: 12 },
});
