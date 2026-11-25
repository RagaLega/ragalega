import type { NavigatorScreenParams } from '@react-navigation/native';
import type { BookingType, ServiceCategory, UserRole } from '../types/common';

export type AuthStackParamList = {
  RoleSelect: undefined;
  Login: { role: UserRole; notice?: string };
  RegisterCustomer: undefined;
  RegisterPartner: undefined;
  EditPartnerRegistration: { partnerId: string };
};

export type CustomerTabParamList = {
  Home: undefined;
  Search: { category?: ServiceCategory } | undefined;
  Orders: undefined;
  Profile: undefined;
};

export type CustomerStackParamList = {
  CustomerTabs: NavigatorScreenParams<CustomerTabParamList>;
  PartnerDetail: { partnerId: string };
  Booking: { partnerId: string; serviceId?: string; bookingType?: BookingType };
  OrderDetail: { orderId: string };
  Tracking: { orderId: string };
  Review: { orderId: string };
  Help: undefined;
};

export type PartnerTabParamList = {
  Dashboard: undefined;
  Services: undefined;
  PartnerOrders: undefined;
  Finance: undefined;
};

export type PartnerStackParamList = {
  PartnerTabs: undefined;
  Therapists: undefined;
  PartnerProfile: undefined;
  PartnerOrderDetail: { orderId: string };
  PartnerSchedule: undefined;
};

export type AdminTabParamList = {
  AdminDashboard: undefined;
  Verification: undefined;
};

export type AdminStackParamList = {
  AdminTabs: undefined;
};
