import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BookingScreen } from '../features/customer/screens/BookingScreen';
import { HelpScreen } from '../features/customer/screens/HelpScreen';
import { OrderDetailScreen } from '../features/customer/screens/OrderDetailScreen';
import { PartnerDetailScreen } from '../features/customer/screens/PartnerDetailScreen';
import { ReviewScreen } from '../features/customer/screens/ReviewScreen';
import { TrackingScreen } from '../features/customer/screens/TrackingScreen';
import { CustomerTabs } from './CustomerTabs';
import type { CustomerStackParamList } from './types';

const Stack = createNativeStackNavigator<CustomerStackParamList>();

export function CustomerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
      <Stack.Screen name="PartnerDetail" component={PartnerDetailScreen} />
      <Stack.Screen name="Booking" component={BookingScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="Tracking" component={TrackingScreen} />
      <Stack.Screen name="Review" component={ReviewScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
    </Stack.Navigator>
  );
}
