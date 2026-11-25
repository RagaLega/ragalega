import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import env, { hasFirebaseConfig } from './env';

const app: FirebaseApp | null = hasFirebaseConfig
  ? getApps().length > 0
    ? getApp()
    : initializeApp(env.firebase)
  : null;

function createFirestore(firebaseApp: FirebaseApp): Firestore {
  try {
    return initializeFirestore(firebaseApp, { ignoreUndefinedProperties: true });
  } catch {
    return getFirestore(firebaseApp);
  }
}

export const firebaseApp = app;
export const auth: Auth | null = app ? getAuth(app) : null;
export const firestore: Firestore | null = app ? createFirestore(app) : null;
export const storage: FirebaseStorage | null = app ? getStorage(app) : null;
