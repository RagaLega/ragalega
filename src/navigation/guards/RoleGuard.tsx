import { type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/common';

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, status, signOut } = useAuth();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Text variant="bodyMedium">Anda tidak memiliki akses ke halaman ini.</Text>
        <Button mode="contained" style={{ marginTop: 16 }} onPress={() => void signOut()}>
          Kembali ke Login
        </Button>
      </View>
    );
  }

  return <>{children}</>;
}
