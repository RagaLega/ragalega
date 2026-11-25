const env = {
  appName: process.env.EXPO_PUBLIC_APP_NAME ?? 'Raga Lega',
  environment: process.env.EXPO_PUBLIC_ENV ?? 'dev',
  useMockAuth: process.env.EXPO_PUBLIC_USE_MOCK_AUTH !== 'false',
  useFirebaseAuth: process.env.EXPO_PUBLIC_USE_FIREBASE_AUTH === 'true',
  allowLocalDemo: process.env.EXPO_PUBLIC_ALLOW_LOCAL_DEMO !== 'false',
  adminSeedPhone: process.env.EXPO_PUBLIC_ADMIN_SEED_PHONE ?? '',
  adminSeedPassword: process.env.EXPO_PUBLIC_ADMIN_SEED_PASSWORD ?? '',
  whatsappOtpEndpoint: process.env.EXPO_PUBLIC_WHATSAPP_OTP_ENDPOINT ?? '',
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  },
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
};

export const hasFirebaseConfig = Boolean(
  env.firebase.apiKey && env.firebase.projectId && env.firebase.appId,
);

export const hasMapsConfig = Boolean(env.googleMapsApiKey);

export const authMode = env.useFirebaseAuth && hasFirebaseConfig ? 'firebase' : 'local';

export const localDemoEnabled = authMode === 'local' && env.allowLocalDemo;

export default env;
