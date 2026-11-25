import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import env, { authMode, localDemoEnabled } from '../config/env';
import { firestore } from '../config/firebase';
import { seedPartners, seedServices, seedTherapists } from '../data/seed';
import type { PartnerProfile, ServiceItem, Therapist } from '../types/business';
import type { UserProfile } from '../types/user';
import { createSalt, hashPassword } from '../utils/crypto';

export type CollectionName =
  | 'users'
  | 'partners'
  | 'services'
  | 'therapists'
  | 'orders'
  | 'reviews'
  | 'transactions'
  | 'complaints';

interface StoredRecord {
  id?: string;
  uid?: string;
}

export interface StoreCondition {
  field: string;
  value: string | number | boolean | null;
}

function recordId(item: StoredRecord): string {
  return item.id ?? item.uid ?? '';
}

const storageKeys: Record<CollectionName, string> = {
  users: '@ragalega/users',
  partners: '@ragalega/partners',
  services: '@ragalega/services',
  therapists: '@ragalega/therapists',
  orders: '@ragalega/orders',
  reviews: '@ragalega/reviews',
  transactions: '@ragalega/transactions',
  complaints: '@ragalega/complaints',
};

export const isRemoteStore = authMode === 'firebase' && Boolean(firestore);
export const isDemoDataEnabled = localDemoEnabled && !isRemoteStore;
export const storeModeLabel = authMode === 'firebase'
  ? 'Firebase'
  : isDemoDataEnabled
    ? 'Demo lokal'
    : 'Penyimpanan lokal';

async function readLocal<T extends StoredRecord>(name: CollectionName): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(storageKeys[name]);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function writeLocal<T extends StoredRecord>(name: CollectionName, items: T[]): Promise<void> {
  await AsyncStorage.setItem(storageKeys[name], JSON.stringify(items));
}

async function ensureSeed(name: CollectionName, seed: StoredRecord[]): Promise<void> {
  const existing = await readLocal<StoredRecord>(name);
  if (existing.length === 0) {
    await writeLocal(name, seed);
  }
}

async function ensureAdmin(): Promise<void> {
  const phone = env.adminSeedPhone.trim();
  const password = env.adminSeedPassword;
  if (!phone || !password) {
    return;
  }
  const users = await readLocal<UserProfile>('users');
  if (users.some((user) => user.role === 'admin' && user.phone === phone)) {
    return;
  }
  const salt = await createSalt();
  const passwordHash = await hashPassword(password, salt);
  const admin: UserProfile = {
    uid: `admin_${Date.now().toString(36)}`,
    name: 'Administrator RagaLega',
    phone,
    role: 'admin',
    passwordHash,
    passwordSalt: salt,
    verificationStatus: 'disetujui',
    createdAt: new Date().toISOString(),
    favoritePartnerIds: [],
  };
  await writeLocal('users', [...users, admin]);
}

export async function initializeStore(): Promise<void> {
  if (isRemoteStore || !isDemoDataEnabled) {
    return;
  }
  await ensureSeed('partners', seedPartners as StoredRecord[]);
  await ensureSeed('services', seedServices as StoredRecord[]);
  await ensureSeed('therapists', seedTherapists as StoredRecord[]);
  await ensureAdmin();
}

export async function getAll<T extends StoredRecord>(name: CollectionName): Promise<T[]> {
  if (isRemoteStore && firestore) {
    const snapshot = await getDocs(collection(firestore, name));
    return snapshot.docs.map((item) => {
      const data = item.data();
      return { ...data, id: data.id ?? item.id } as T;
    });
  }
  return readLocal<T>(name);
}

export async function getById<T extends StoredRecord>(
  name: CollectionName,
  id: string,
): Promise<T | null> {
  if (isRemoteStore && firestore) {
    const snapshot = await getDoc(doc(firestore, name, id));
    if (!snapshot.exists()) {
      return null;
    }
    const data = snapshot.data();
    return { ...data, id: data.id ?? id } as T;
  }
  const items = await readLocal<T>(name);
  return items.find((item) => recordId(item) === id) ?? null;
}

export async function queryWhere<T extends StoredRecord>(
  name: CollectionName,
  conditions: StoreCondition[],
): Promise<T[]> {
  if (isRemoteStore && firestore) {
    const constraints = conditions.map((condition) => where(condition.field, '==', condition.value));
    const snapshot = await getDocs(query(collection(firestore, name), ...constraints));
    return snapshot.docs.map((item) => {
      const data = item.data();
      return { ...data, id: data.id ?? item.id } as T;
    });
  }
  const items = await readLocal<T>(name);
  return items.filter((item) =>
    conditions.every(
      (condition) => (item as unknown as Record<string, unknown>)[condition.field] === condition.value,
    ),
  );
}

export async function upsert<T extends StoredRecord>(name: CollectionName, item: T): Promise<void> {
  const id = recordId(item);
  if (isRemoteStore && firestore) {
    await setDoc(doc(firestore, name, id), item);
    return;
  }
  const items = await readLocal<T>(name);
  const index = items.findIndex((existing) => recordId(existing) === id);
  if (index >= 0) {
    items[index] = item;
  } else {
    items.push(item);
  }
  await writeLocal(name, items);
}

export async function remove(name: CollectionName, id: string): Promise<void> {
  if (isRemoteStore && firestore) {
    await deleteDoc(doc(firestore, name, id));
    return;
  }
  const items = await readLocal<StoredRecord>(name);
  await writeLocal(
    name,
    items.filter((item) => recordId(item) !== id),
  );
}

export async function replaceAll<T extends StoredRecord>(name: CollectionName, items: T[]): Promise<void> {
  if (isRemoteStore && firestore) {
    throw new Error('replaceAll tidak didukung pada mode Firestore.');
  }
  await writeLocal(name, items);
}

export function getSeedPartners(): PartnerProfile[] {
  return isDemoDataEnabled ? seedPartners : [];
}

export function getSeedServices(): ServiceItem[] {
  return isDemoDataEnabled ? seedServices : [];
}

export function getSeedTherapists(): Therapist[] {
  return isDemoDataEnabled ? seedTherapists : [];
}
