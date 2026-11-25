import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, firestore } from '../config/firebase';
import type { UserRole } from '../types/common';
import type { RegisterCustomerInput, RegisterPartnerInput } from '../types/auth';
import type { UserProfile } from '../types/user';
import { isPhone, isStrongPassword } from '../utils/validation';
import { toPublicUser } from './localAuthService';

export { toPublicUser };

function requireFirebase() {
  if (!auth || !firestore) {
    throw new Error('Firebase belum dikonfigurasi. Isi env Firebase terlebih dahulu.');
  }
  return { auth, firestore };
}

function emailFromPhone(phone: string): string {
  const digits = phone.trim().replace(/\D/g, '');
  if (!digits) {
    throw new Error('Nomor HP tidak valid.');
  }
  return `${digits}@ragalega.app`;
}

function requireOtpProof(proof?: string): void {
  if (!proof) {
    throw new Error('Verifikasi OTP dari gateway belum tersedia.');
  }
}

async function readUserDoc(uid: string): Promise<UserProfile | null> {
  const { firestore: db } = requireFirebase();
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) {
    return null;
  }
  const data = snapshot.data() as Partial<UserProfile>;
  return {
    uid,
    name: data.name ?? '',
    phone: data.phone ?? '',
    email: data.email,
    role: data.role ?? 'customer',
    address: data.address,
    partnerId: data.partnerId,
    verificationStatus: data.verificationStatus ?? 'disetujui',
    rejectionReason: data.rejectionReason,
    createdAt: data.createdAt ?? new Date().toISOString(),
    favoritePartnerIds: data.favoritePartnerIds ?? [],
  };
}

export async function findUserByPhone(phone: string): Promise<UserProfile | null> {
  const { firestore: db } = requireFirebase();
  const items = await getDocs(query(collection(db, 'users'), where('phone', '==', phone.trim()), limit(1)));
  const first = items.docs[0];
  if (!first) {
    return null;
  }
  return readUserDoc(first.id);
}

export async function findUserByPartnerId(partnerId: string): Promise<UserProfile | null> {
  const { firestore: db } = requireFirebase();
  const items = await getDocs(query(collection(db, 'users'), where('partnerId', '==', partnerId), limit(1)));
  const first = items.docs[0];
  if (!first) {
    return null;
  }
  return readUserDoc(first.id);
}

export async function registerCustomer(
  input: RegisterCustomerInput,
  otpProof?: string,
): Promise<UserProfile> {
  requireOtpProof(otpProof);
  if (!input.name.trim() || !isPhone(input.phone) || !isStrongPassword(input.password)) {
    throw new Error('Data registrasi pelanggan tidak valid.');
  }
  const { auth: firebaseAuth, firestore: db } = requireFirebase();
  let credential;
  try {
    credential = await createUserWithEmailAndPassword(
      firebaseAuth,
      emailFromPhone(input.phone),
      input.password,
    );
  } catch (caught) {
    if ((caught as { code?: string }).code === 'auth/email-already-in-use') {
      throw new Error('Nomor HP sudah terdaftar.');
    }
    throw caught;
  }
  const user: UserProfile = {
    uid: credential.user.uid,
    name: input.name.trim(),
    phone: input.phone.trim(),
    role: 'customer',
    verificationStatus: 'disetujui',
    createdAt: new Date().toISOString(),
    favoritePartnerIds: [],
  };
  try {
    await updateProfile(credential.user, { displayName: user.name });
    await setDoc(doc(db, 'users', user.uid), user);
  } catch (caught) {
    await deleteUser(credential.user).catch(() => undefined);
    throw caught;
  }
  return user;
}

export async function registerPartner(
  input: RegisterPartnerInput,
  otpProof?: string,
): Promise<UserProfile> {
  requireOtpProof(otpProof);
  if (
    !input.name.trim() ||
    !isPhone(input.phone) ||
    !isStrongPassword(input.password) ||
    !input.businessName.trim() ||
    !input.businessAddress.trim()
  ) {
    throw new Error('Data registrasi mitra tidak valid.');
  }
  const { auth: firebaseAuth, firestore: db } = requireFirebase();
  let credential;
  try {
    credential = await createUserWithEmailAndPassword(
      firebaseAuth,
      emailFromPhone(input.phone),
      input.password,
    );
  } catch (caught) {
    if ((caught as { code?: string }).code === 'auth/email-already-in-use') {
      throw new Error('Nomor HP sudah terdaftar.');
    }
    throw caught;
  }
  const user: UserProfile = {
    uid: credential.user.uid,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    role: 'partner',
    address: input.address.trim(),
    partnerId: input.partnerId,
    verificationStatus: input.verificationStatus,
    rejectionReason: input.rejectionReason,
    createdAt: new Date().toISOString(),
    favoritePartnerIds: [],
  };
  try {
    await updateProfile(credential.user, { displayName: user.name });
    await setDoc(doc(db, 'users', user.uid), user);
  } catch (caught) {
    await deleteUser(credential.user).catch(() => undefined);
    throw caught;
  }
  return user;
}

export async function login(
  phone: string,
  password: string,
  role: UserRole,
  name?: string,
): Promise<UserProfile> {
  const { auth: firebaseAuth } = requireFirebase();
  const credential = await signInWithEmailAndPassword(firebaseAuth, emailFromPhone(phone), password);
  const user = await readUserDoc(credential.user.uid);
  if (!user || user.role !== role) {
    await signOut(firebaseAuth);
    throw new Error('Informasi login tidak sesuai.');
  }
  if (role === 'customer' && (!name || user.name.trim().toLowerCase() !== name.trim().toLowerCase())) {
    await signOut(firebaseAuth);
    throw new Error('Informasi login tidak sesuai.');
  }
  if (role === 'partner' && user.verificationStatus !== 'disetujui') {
    await signOut(firebaseAuth);
    return user;
  }
  return user;
}

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  const { auth: firebaseAuth } = requireFirebase();
  if (!firebaseAuth.currentUser) {
    return null;
  }
  return readUserDoc(firebaseAuth.currentUser.uid);
}

export async function getUserByUid(uid: string): Promise<UserProfile | null> {
  requireFirebase();
  return readUserDoc(uid);
}

export async function deleteCreatedAccount(uid: string): Promise<void> {
  const { auth: firebaseAuth, firestore: db } = requireFirebase();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    return;
  }
  await deleteDoc(doc(db, 'users', uid)).catch(() => undefined);
  await deleteUser(currentUser).catch(() => undefined);
}

export function observeAuth(callback: (user: UserProfile | null) => void): () => void {
  const { auth: firebaseAuth } = requireFirebase();
  return onAuthStateChanged(firebaseAuth, (firebaseUser) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }
    readUserDoc(firebaseUser.uid).then(callback).catch(() => callback(null));
  });
}

export async function signOutAuth(): Promise<void> {
  const { auth: firebaseAuth } = requireFirebase();
  await signOut(firebaseAuth);
}

export async function updateUser(user: UserProfile): Promise<void> {
  const { firestore: db } = requireFirebase();
  await setDoc(doc(db, 'users', user.uid), user, { merge: true });
}

export async function changePassword(currentPassword: string, nextPassword: string): Promise<void> {
  const { auth: firebaseAuth } = requireFirebase();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser?.email) {
    throw new Error('Sesi Firebase tidak ditemukan.');
  }
  const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
  await reauthenticateWithCredential(currentUser, credential);
  await updatePassword(currentUser, nextPassword);
}
