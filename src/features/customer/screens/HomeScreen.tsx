import { useCallback, useState, type ComponentProps } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button, Card, Snackbar, Text } from 'react-native-paper';
import { AppBar } from '../../../components/AppBar';
import { EmptyState } from '../../../components/EmptyState';
import { Screen } from '../../../components/Screen';
import { tokens } from '../../../theme/tokens';
import { useAuth } from '../../../context/AuthContext';
import type { CustomerStackParamList, CustomerTabParamList } from '../../../navigation/types';
import { getServices, listPartners } from '../../../services/partnerService';
import { listPartnerReviews } from '../../../services/reviewService';
import { isDemoDataEnabled } from '../../../repositories/store';
import type { PartnerProfile } from '../../../types/business';
import type { ServiceCategory } from '../../../types/common';
import { formatCurrency } from '../../../utils/format';

type Navigation = NativeStackNavigationProp<CustomerStackParamList & CustomerTabParamList>;
type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

interface PartnerRow {
  partner: PartnerProfile;
  rating: number;
  reviewCount: number;
  startingPrice: number;
}

const CATEGORIES: { label: string; value: ServiceCategory }[] = [
  { label: 'Spa', value: 'spa' },
  { label: 'Refleksi', value: 'refleksi' },
  { label: 'Pijat', value: 'pijat' },
];

const CATEGORY_ICONS: Record<ServiceCategory, IconName> = {
  spa: 'spa',
  refleksi: 'foot-print',
  pijat: 'hand-heart',
};

function categoryLabel(value: ServiceCategory): string {
  return CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

export function HomeScreen() {
  const navigation = useNavigation<Navigation>();
  const { user } = useAuth();
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const items = await listPartners();
      const rows = await Promise.all(
        items.map(async (partner) => {
          const [services, reviews] = await Promise.all([
            getServices(partner.id),
            listPartnerReviews(partner.id),
          ]);
          return {
            partner,
            rating: reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0,
            reviewCount: reviews.length,
            startingPrice: services.length > 0 ? Math.min(...services.map((item) => item.price)) : 0,
          };
        }),
      );
      setPartners(rows.slice(0, 6));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Data usaha gagal dimuat.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const favorites = partners.filter((row) => user?.favoritePartnerIds.includes(row.partner.id));

  return (
    <Screen>
      <AppBar
        title="RagaLega"
        subtitle={`Halo, ${user?.name ?? 'Pelanggan'}`}
        action={
          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => navigation.navigate('Help')}
            accessibilityLabel="Bantuan dan panduan"
          >
            <MaterialCommunityIcons name="help-circle-outline" size={24} color={tokens.color.primary} />
          </TouchableOpacity>
        }
      />
      <Card style={styles.hero}>
        <Card.Content>
          <Text variant="headlineSmall" style={styles.heroTitle}>
            Temukan layanan terapi terbaik
          </Text>
          <Text variant="bodyMedium" style={styles.muted}>
            Cari usaha terverifikasi, pilih layanan, lalu pesan dengan status yang dapat dipantau.
          </Text>
        </Card.Content>
        <Card.Actions>
          <Button mode="contained" onPress={() => navigation.navigate('Search')}>
            Cari Layanan
          </Button>
          <Button onPress={() => navigation.navigate('Orders')}>Pesanan Saya</Button>
        </Card.Actions>
      </Card>
      <Text variant="titleMedium" style={styles.section}>Kategori Layanan</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
        {CATEGORIES.map((item) => {
          const active = selectedCategory === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              style={[styles.categoryChip, active ? styles.categoryChipActive : null]}
              onPress={() => {
                setSelectedCategory(item.value);
                navigation.navigate('Search', { category: item.value });
              }}
            >
              <MaterialCommunityIcons
                name={CATEGORY_ICONS[item.value]}
                size={18}
                color={active ? tokens.color.surface : tokens.color.primary}
              />
              <Text style={[styles.categoryChipText, active ? styles.categoryChipTextActive : null]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {favorites.length > 0 ? (
        <>
          <Text variant="titleMedium" style={styles.section}>Favorit Anda</Text>
          {favorites.map((row) => (
            <PartnerCard key={row.partner.id} row={row} onPress={() => navigation.navigate('PartnerDetail', { partnerId: row.partner.id })} />
          ))}
        </>
      ) : null}
      <Text variant="titleMedium" style={styles.section}>Usaha Terverifikasi</Text>
      {partners.length === 0 ? (
        <EmptyState
          title="Belum ada usaha terverifikasi"
          description="Data usaha akan muncul setelah admin menyetujui pendaftaran mitra."
          actionLabel="Cari Layanan"
          onAction={() => navigation.navigate('Search')}
        />
      ) : (
        partners.map((row) => (
          <PartnerCard
            key={row.partner.id}
            row={row}
            onPress={() => navigation.navigate('PartnerDetail', { partnerId: row.partner.id })}
          />
        ))
      )}
      <Snackbar visible={Boolean(error)} onDismiss={() => setError('')} duration={5000}>
        {error}
      </Snackbar>
    </Screen>
  );
}

function PartnerCard({ row, onPress }: { row: PartnerRow; onPress: () => void }) {
  return (
    <Card style={styles.card} onPress={onPress}>
      {row.partner.photoUri ? (
        <Card.Cover source={{ uri: row.partner.photoUri }} style={styles.cover} />
      ) : null}
      <Card.Content>
        <View style={styles.cardHeader}>
          <Text variant="titleMedium" style={styles.partnerName}>{row.partner.name}</Text>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText}>{categoryLabel(row.partner.category)}</Text>
          </View>
        </View>
        {isDemoDataEnabled ? <Text variant="labelMedium" style={styles.badge}>Data Demo</Text> : null}
        <Text variant="bodyMedium" style={styles.muted}>{row.partner.address}</Text>
        <View style={styles.ratingRow}>
          <MaterialCommunityIcons name="star" size={16} color={tokens.color.accent} />
          <Text variant="bodyMedium" style={styles.rating}>
            {row.reviewCount > 0 ? row.rating.toFixed(1) : 'Belum ada rating'}
          </Text>
          <Text variant="bodyMedium" style={styles.reviewCount}>({row.reviewCount} ulasan)</Text>
        </View>
        <Text variant="labelLarge" style={styles.price}>
          {row.startingPrice > 0 ? `Mulai ${formatCurrency(row.startingPrice)}` : 'Harga belum tersedia'}
        </Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  helpButton: {
    padding: 6,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.primarySoft,
  },
  hero: {
    marginBottom: 12,
    backgroundColor: tokens.color.primarySoft,
    borderColor: tokens.color.primary,
    borderWidth: 1,
    borderRadius: 16,
    ...tokens.shadow.card,
  },
  heroTitle: { color: tokens.color.primaryDark, fontWeight: '700' },
  card: {
    marginBottom: 12,
    backgroundColor: tokens.color.surface,
    borderRadius: 16,
    ...tokens.shadow.card,
  },
  cover: {
    height: 130,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  partnerName: { flexShrink: 1, color: tokens.color.text, fontWeight: '700' },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.accentSoft,
  },
  categoryPillText: { color: tokens.color.warning, fontSize: 12, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  rating: { color: tokens.color.text, fontSize: 13, fontWeight: '600' },
  reviewCount: { color: tokens.color.textMuted, fontSize: 13 },
  price: { marginTop: 8, color: tokens.color.primaryDark, fontWeight: '700' },
  section: { marginTop: 12, marginBottom: 8 },
  muted: { color: tokens.color.textMuted, fontSize: 13, lineHeight: 18, marginTop: 4 },
  badge: { color: tokens.color.warning, fontSize: 13, lineHeight: 18, marginTop: 6 },
  categoryRow: { gap: 8, paddingVertical: 4 },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    borderColor: tokens.color.primary,
    backgroundColor: tokens.color.surface,
  },
  categoryChipActive: { backgroundColor: tokens.color.primary },
  categoryChipText: { color: tokens.color.primary, fontSize: 13, fontWeight: '600' },
  categoryChipTextActive: { color: tokens.color.surface },
});
