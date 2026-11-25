import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PartnerOrderDetailScreen } from '../features/partner/screens/PartnerOrderDetailScreen';
import { PartnerProfileScreen } from '../features/partner/screens/PartnerProfileScreen';
import { PartnerScheduleScreen } from '../features/partner/screens/PartnerScheduleScreen';
import { TherapistsScreen } from '../features/partner/screens/TherapistsScreen';
import { PartnerTabs } from './PartnerTabs';
import type { PartnerStackParamList } from './types';

const Stack = createNativeStackNavigator<PartnerStackParamList>();

export function PartnerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PartnerTabs" component={PartnerTabs} />
      <Stack.Screen name="Therapists" component={TherapistsScreen} />
      <Stack.Screen name="PartnerProfile" component={PartnerProfileScreen} />
      <Stack.Screen name="PartnerOrderDetail" component={PartnerOrderDetailScreen} />
      <Stack.Screen name="PartnerSchedule" component={PartnerScheduleScreen} />
    </Stack.Navigator>
  );
}
