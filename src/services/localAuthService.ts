import { getById, getAll, remove, upsert } from '../repositories/store';
import type { UserRole } from '../types/common';
import type { RegisterCustomerInput, RegisterPartnerInput } from '../types/auth';
import type { PublicUser, UserProfile } from '../types/user';
import { createSalt, hashPassword } from '../utils/crypto';
import { createId } from '../utils/id';
import { isPhone, isStrongPassword } from '../utils/validation';

export function toPublicUser(user: UserProfile): PublicUser {
  return {
    uid: user.uid,
    name: user.name,
    phone: user.phone,
    email: user.email,
    role: user.role,
    address: user.address,
    partnerId: user.partnerId,
    verificationStatus: user.verificationStatus,
    rejectionReason: user.rejectionReason,
    createdAt: user.createdAt,
    favoritePartnerIds: user.favoritePartnerIds,
  };
}

export async function findUserByPhone(phone: string): Promise<UserProfile | null> {
  const users = await getAll<UserProfile>('users');
  return users.find((user) => user.phone === phone.trim()) ?? null;
}

export async function findUserByPartnerId(partnerId: string): Promise<UserProfile | null> {
  const users = await getAll<UserProfile>('users');
  return users.find((user) => user.partnerId === partnerId) ?? null;
}

export async function registerCustomer(input: RegisterCustomerInput): Promise<UserProfile> {
  if (!input.name.trim()) {
    throw new Error('Nama lengkap wajib diisi.');
  }
  if (!isPhone(input.phone)) {
    throw new Error('Nomor HP harus berisi 10-15 angka.');
  }
  if (!isStrongPassword(input.password)) {
    throw new Error('Kata sandi tidak memenuhi syarat kekuatan.');
  }
  if (await findUserByPhone(input.phone)) {
    throw new Error('Nomor HP sudah terdaftar.');
  }
  const salt = await createSalt();
  const user: UserProfile = {
    uid: createId('user'),
    name: input.name.trim(),
    phone: input.phone.trim(),
    role: 'customer',
    passwordHash: await hashPassword(input.password, salt),
    passwordSalt: salt,
    verificationStatus: 'disetujui',
    createdAt: new Date().toISOString(),
    favoritePartnerIds: [],
  };
  await upsert('users', user);
  return user;
}

export async function registerPartner(input: RegisterPartnerInput): Promise<UserProfile> {
  if (!input.name.trim()) {
    throw new Error('Nama pemilik wajib diisi.');
  }
  if (!isPhone(input.phone)) {
    throw new Error('Nomor HP harus berisi 10-15 angka.');
  }
  if (!isStrongPassword(input.password)) {
    throw new Error('Kata sandi tidak memenuhi syarat kekuatan.');
  }
  if (!input.businessName.trim() || !input.businessAddress.trim()) {
    throw new Error('Nama dan alamat usaha wajib diisi.');
  }
  if (await findUserByPhone(input.phone)) {
    throw new Error('Nomor HP sudah terdaftar.');
  }
  const salt = await createSalt();
  const user: UserProfile = {
    uid: createId('user'),
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    role: 'partner',
    passwordHash: await hashPassword(input.password, salt),
    passwordSalt: salt,
    address: input.address.trim(),
    partnerId: input.partnerId,
    verificationStatus: input.verificationStatus,
    rejectionReason: input.rejectionReason,
    createdAt: new Date().toISOString(),
    favoritePartnerIds: [],
  };
  await upsert('users', user);
  await linkPartnerOwner(input.partnerId, user.uid);
  return user;
}

export async function linkPartnerOwner(partnerId: string, ownerId: string): Promise<void> {
  const partner = await getById<{ id?: string; ownerId?: string }>('partners', partnerId);
  if (partner) {
    await upsert('partners', { ...partner, ownerId });
  }
}

export async function login(
  phone: string,
  password: string,
  role: UserRole,
  name?: string,
): Promise<UserProfile> {
  const user = await findUserByPhone(phone);
  if (!user || user.role !== role) {
    throw new Error('Informasi login tidak sesuai.');
  }
  if (role === 'customer' && (!name || user.name.trim().toLowerCase() !== name.trim().toLowerCase())) {
    throw new Error('Informasi login tidak sesuai.');
  }
  if (!user.passwordHash || !user.passwordSalt) {
    throw new Error('Akun lokal tidak memiliki kata sandi. Gunakan mode Firebase.');
  }
  const hash = await hashPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash) {
    throw new Error('Informasi login tidak sesuai.');
  }
  return user;
}

export async function updateUser(user: UserProfile): Promise<void> {
  await upsert('users', user);
}

export async function getUser(uid: string): Promise<UserProfile | null> {
  return getById<UserProfile>('users', uid);
}

export async function deleteCreatedAccount(uid: string): Promise<void> {
  await remove('users', uid);
}
