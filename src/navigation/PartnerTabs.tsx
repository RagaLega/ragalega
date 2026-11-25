import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DashboardScreen } from '../features/partner/screens/DashboardScreen';
import { FinanceScreen } from '../features/partner/screens/FinanceScreen';
import { PartnerOrdersScreen } from '../features/partner/screens/PartnerOrdersScreen';
import { ServicesScreen } from '../features/partner/screens/ServicesScreen';
import { tokens } from '../theme/tokens';
import type { PartnerTabParamList } from './types';

const Tab = createBottomTabNavigator<PartnerTabParamList>();

export function PartnerTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.color.primary,
        tabBarInactiveTintColor: tokens.color.textMuted,
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: tokens.color.surface,
          borderTopColor: tokens.color.border,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons name={focused ? 'view-dashboard' : 'view-dashboard-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Services"
        component={ServicesScreen}
        options={{
          title: 'Layanan',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons name={focused ? 'spa' : 'spa-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="PartnerOrders"
        component={PartnerOrdersScreen}
        options={{
          title: 'Pesanan',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons name={focused ? 'clipboard-list' : 'clipboard-list-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Finance"
        component={FinanceScreen}
        options={{
          title: 'Keuangan',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons name={focused ? 'wallet' : 'wallet-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
