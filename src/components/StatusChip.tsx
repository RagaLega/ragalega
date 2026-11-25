import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { Chip } from 'react-native-paper';
import { tokens } from '../theme/tokens';
import type { OrderStatus, PartnerVerificationStatus } from '../types/common';

const ORDER_LABELS: Record<OrderStatus, string> = {
  menunggu: 'Menunggu Konfirmasi',
  diterima: 'Diterima',
  dalam_perjalanan: 'Dalam Perjalanan',
  tiba: 'Tiba di Lokasi',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
  ditolak: 'Ditolak',
};

const VERIFICATION_LABELS: Record<PartnerVerificationStatus, string> = {
  menunggu: 'Menunggu Verifikasi',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
};

type Tone = 'warning' | 'info' | 'success' | 'danger';

interface ToneStyles {
  chip: ViewStyle;
  text: TextStyle;
}

const ORDER_TONES: Record<OrderStatus, Tone> = {
  menunggu: 'warning',
  diterima: 'info',
  dalam_perjalanan: 'info',
  tiba: 'info',
  selesai: 'success',
  dibatalkan: 'danger',
  ditolak: 'danger',
};

const VERIFICATION_TONES: Record<PartnerVerificationStatus, Tone> = {
  menunggu: 'warning',
  disetujui: 'success',
  ditolak: 'danger',
};

const tones: Record<Tone, ToneStyles> = {
  warning: {
    chip: { backgroundColor: tokens.color.warningSoft, borderColor: tokens.color.accent },
    text: { color: tokens.color.warning },
  },
  info: {
    chip: { backgroundColor: tokens.color.primarySoft, borderColor: tokens.color.primary },
    text: { color: tokens.color.primaryDark },
  },
  success: {
    chip: { backgroundColor: tokens.color.successSoft, borderColor: tokens.color.success },
    text: { color: tokens.color.success },
  },
  danger: {
    chip: { backgroundColor: tokens.color.dangerSoft, borderColor: tokens.color.danger },
    text: { color: tokens.color.danger },
  },
};

export function StatusChip({ status }: { status: OrderStatus }) {
  const tone = tones[ORDER_TONES[status]];
  return (
    <Chip style={[styles.chip, tone.chip]} textStyle={[styles.text, tone.text]}>
      {ORDER_LABELS[status]}
    </Chip>
  );
}

export function VerificationChip({ status }: { status: PartnerVerificationStatus }) {
  const tone = tones[VERIFICATION_TONES[status]];
  return (
    <Chip style={[styles.chip, tone.chip]} textStyle={[styles.text, tone.text]}>
      {VERIFICATION_LABELS[status]}
    </Chip>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', marginVertical: tokens.space.xs, borderWidth: 1 },
  text: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
});
