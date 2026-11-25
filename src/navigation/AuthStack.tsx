import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EditPartnerRegistrationScreen } from '../features/auth/screens/EditPartnerRegistrationScreen';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { RegisterCustomerScreen } from '../features/auth/screens/RegisterCustomerScreen';
import { RegisterPartnerScreen } from '../features/auth/screens/RegisterPartnerScreen';
import { RoleSelectScreen } from '../features/auth/screens/RoleSelectScreen';
import type { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="RoleSelect" component={RoleSelectScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="RegisterCustomer" component={RegisterCustomerScreen} />
      <Stack.Screen name="RegisterPartner" component={RegisterPartnerScreen} />
      <Stack.Screen name="EditPartnerRegistration" component={EditPartnerRegistrationScreen} />
    </Stack.Navigator>
  );
}
