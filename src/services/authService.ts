import AsyncStorage from '@react-native-async-storage/async-storage';
import { authMode } from '../config/env';
import type { RegisterCustomerInput, RegisterPartnerInput } from '../types/auth';
import type { UserProfile } from '../types/user';
import { createSalt, hashPassword } from '../utils/crypto';
import * as firebaseAuthService from './firebaseAuthService';
import * as localAuthService from './localAuthService';

const SESSION_KEY = '@ragalega/session';

export { authMode };
export type { RegisterCustomerInput, RegisterPartnerInput, OtpVerification } from '../types/auth';

export const authModeLabel = authMode === 'firebase' ? 'Firebase Auth' : 'Mode demo lokal';

export const toPublicUser = localAuthService.toPublicUser;

export async function registerCustomer(
  input: RegisterCustomerInput,
  otpProof?: string,
): Promise<UserProfile> {
  if (authMode === 'firebase') {
    return firebaseAuthService.registerCustomer(input, otpProof);
  }
  return localAuthService.registerCustomer(input);
}

export async function registerPartner(
  input: RegisterPartnerInput,
  otpProof?: string,
): Promise<UserProfile> {
  if (authMode === 'firebase') {
    return firebaseAuthService.registerPartner(input, otpProof);
  }
  return localAuthService.registerPartner(input);
}

export async function login(
  phone: string,
  password: string,
  role: 'customer' | 'partner' | 'admin',
  name?: string,
): Promise<UserProfile> {
  if (authMode === 'firebase') {
    return firebaseAuthService.login(phone, password, role, name);
  }
  return localAuthService.login(phone, password, role, name);
}

export async function findUserByPhone(phone: string): Promise<UserProfile | null> {
  if (authMode === 'firebase') {
    return firebaseAuthService.findUserByPhone(phone);
  }
  return localAuthService.findUserByPhone(phone);
}

export async function findUserByPartnerId(partnerId: string): Promise<UserProfile | null> {
  if (authMode === 'firebase') {
    return firebaseAuthService.findUserByPartnerId(partnerId);
  }
  return localAuthService.findUserByPartnerId(partnerId);
}

export async function getUser(uid: string): Promise<UserProfile | null> {
  if (authMode === 'firebase') {
    return firebaseAuthService.getUserByUid(uid);
  }
  return localAuthService.getUser(uid);
}

export async function deleteCreatedAccount(uid: string): Promise<void> {
  if (authMode === 'firebase') {
    await firebaseAuthService.deleteCreatedAccount(uid);
    return;
  }
  await localAuthService.deleteCreatedAccount(uid);
}

export async function updateUser(user: UserProfile): Promise<void> {
  if (authMode === 'firebase') {
    await firebaseAuthService.updateUser(user);
    return;
  }
  await localAuthService.updateUser(user);
}

export function observeAuth(callback: (user: UserProfile | null) => void): () => void {
  if (authMode === 'firebase') {
    return firebaseAuthService.observeAuth(callback);
  }
  return () => undefined;
}

export async function signOutAuth(): Promise<void> {
  if (authMode === 'firebase') {
    await firebaseAuthService.signOutAuth();
  }
  await AsyncStorage.removeItem(SESSION_KEY);
}

export async function changePassword(currentPassword: string, nextPassword: string): Promise<void> {
  if (authMode === 'firebase') {
    await firebaseAuthService.changePassword(currentPassword, nextPassword);
    return;
  }
  const user = await localAuthService.getUser(await AsyncStorage.getItem(SESSION_KEY) ?? '');
  if (!user?.passwordHash || !user.passwordSalt) {
    throw new Error('Data kata sandi akun tidak ditemukan.');
  }
  const currentHash = await hashPassword(currentPassword, user.passwordSalt);
  if (currentHash !== user.passwordHash) {
    throw new Error('Kata sandi saat ini tidak sesuai.');
  }
  const salt = await createSalt();
  await localAuthService.updateUser({
    ...user,
    passwordHash: await hashPassword(nextPassword, salt),
    passwordSalt: salt,
  });
}
