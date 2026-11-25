import { useAuth } from '../context/AuthContext';
import { AdminStack } from './AdminStack';
import { AuthStack } from './AuthStack';
import { CustomerStack } from './CustomerStack';
import { PartnerStack } from './PartnerStack';
import { RoleGuard } from './guards/RoleGuard';

export function RootNavigator() {
  const { status, user } = useAuth();

  if (status === 'authenticated' && user?.role === 'customer') {
    return (
      <RoleGuard allowedRoles={['customer']}>
        <CustomerStack />
      </RoleGuard>
    );
  }

  if (status === 'authenticated' && user?.role === 'partner') {
    return (
      <RoleGuard allowedRoles={['partner']}>
        <PartnerStack />
      </RoleGuard>
    );
  }

  if (status === 'authenticated' && user?.role === 'admin') {
    return (
      <RoleGuard allowedRoles={['admin']}>
        <AdminStack />
      </RoleGuard>
    );
  }

  return <AuthStack />;
}
