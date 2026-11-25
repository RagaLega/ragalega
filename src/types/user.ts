import type { ID, PartnerVerificationStatus, UserRole } from './common';

export type AccountStatus = 'aktif' | 'menunggu' | 'ditolak';

export interface UserProfile {
  uid: ID;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  passwordHash?: string;
  passwordSalt?: string;
  address?: string;
  partnerId?: ID;
  verificationStatus: PartnerVerificationStatus;
  rejectionReason?: string;
  createdAt: string;
  favoritePartnerIds: ID[];
}

export type PublicUser = Omit<UserProfile, 'passwordHash' | 'passwordSalt'>;
