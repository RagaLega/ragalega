export type ID = string;

export type UserRole = 'customer' | 'partner' | 'admin';

export type ServiceCategory = 'spa' | 'refleksi' | 'pijat';

export type ServiceMode = 'onsite' | 'home' | 'both';

export type BookingType = 'onsite' | 'home';

export type OrderStatus =
  | 'menunggu'
  | 'diterima'
  | 'dalam_perjalanan'
  | 'tiba'
  | 'selesai'
  | 'dibatalkan'
  | 'ditolak';

export type PaymentMethod = 'tunai' | 'transfer' | 'ewallet' | 'qris';

export type PartnerVerificationStatus = 'menunggu' | 'disetujui' | 'ditolak';

export type QueueStatus = 'aktif' | 'selesai';
