import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authMode } from '../config/env';
import { initializeStore } from '../repositories/store';
import {
  getUser,
  login,
  observeAuth,
  registerCustomer,
  registerPartner,
  signOutAuth,
  toPublicUser,
  updateUser,
  type RegisterCustomerInput,
  type RegisterPartnerInput,
} from '../services/authService';
import type { UserRole } from '../types/common';
import type { PublicUser, UserProfile } from '../types/user';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: PublicUser | null;
  status: AuthStatus;
  ready: boolean;
  signIn: (phone: string, password: string, role: UserRole, name?: string) => Promise<UserProfile>;
  registerCustomerAccount: (input: RegisterCustomerInput, otpProof?: string) => Promise<UserProfile>;
  registerPartnerAccount: (input: RegisterPartnerInput, otpProof?: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  saveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  toggleFavorite: (partnerId: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const SESSION_KEY = '@ragalega/session';
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [fullUser, setFullUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (authMode === 'firebase') {
      const unsubscribe = observeAuth((restored) => {
        if (!mounted) {
          return;
        }
        setFullUser(restored);
        setStatus(restored ? 'authenticated' : 'unauthenticated');
        setReady(true);
      });
      return () => {
        mounted = false;
        unsubscribe();
      };
    }
    const restore = async () => {
      await initializeStore();
      const storedUid = await AsyncStorage.getItem(SESSION_KEY);
      const restored = storedUid ? await getUser(storedUid) : null;
      if (!mounted) {
        return;
      }
      setFullUser(restored);
      setStatus(restored ? 'authenticated' : 'unauthenticated');
      setReady(true);
    };
    restore().catch(() => {
      if (mounted) {
        setStatus('unauthenticated');
        setReady(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persistSession = useCallback(async (user: UserProfile | null) => {
    if (authMode === 'firebase') {
      return;
    }
    if (user) {
      await AsyncStorage.setItem(SESSION_KEY, user.uid);
    } else {
      await AsyncStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const signIn = useCallback(
    async (phone: string, password: string, role: UserRole, name?: string) => {
      const user = await login(phone, password, role, name);
      if (user.role === 'partner' && user.verificationStatus !== 'disetujui') {
        return user;
      }
      setFullUser(user);
      setStatus('authenticated');
      await persistSession(user);
      return user;
    },
    [persistSession],
  );

  const registerCustomerAccount = useCallback(
    async (input: RegisterCustomerInput, otpProof?: string) => {
      const user = await registerCustomer(input, otpProof);
      await persistSession(null);
      return user;
    },
    [persistSession],
  );

  const registerPartnerAccount = useCallback(
    async (input: RegisterPartnerInput, otpProof?: string) => {
      const user = await registerPartner(input, otpProof);
      await persistSession(null);
      return user;
    },
    [persistSession],
  );

  const signOut = useCallback(async () => {
    setFullUser(null);
    setStatus('unauthenticated');
    await signOutAuth();
  }, []);

  const saveProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!fullUser) {
        return;
      }
      const updated = { ...fullUser, ...patch };
      await updateUser(updated);
      setFullUser(updated);
    },
    [fullUser],
  );

  const toggleFavorite = useCallback(
    async (partnerId: string) => {
      if (!fullUser) {
        return;
      }
      const favorites = fullUser.favoritePartnerIds.includes(partnerId)
        ? fullUser.favoritePartnerIds.filter((id) => id !== partnerId)
        : [...fullUser.favoritePartnerIds, partnerId];
      const updated = { ...fullUser, favoritePartnerIds: favorites };
      await updateUser(updated);
      setFullUser(updated);
    },
    [fullUser],
  );

  const refreshUser = useCallback(async () => {
    if (!fullUser) {
      return;
    }
    const updated = await getUser(fullUser.uid);
    if (updated) {
      setFullUser(updated);
    }
  }, [fullUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: fullUser ? toPublicUser(fullUser) : null,
      status,
      ready,
      signIn,
      registerCustomerAccount,
      registerPartnerAccount,
      signOut,
      saveProfile,
      toggleFavorite,
      refreshUser,
    }),
    [
      fullUser,
      status,
      ready,
      signIn,
      registerCustomerAccount,
      registerPartnerAccount,
      signOut,
      saveProfile,
      toggleFavorite,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
