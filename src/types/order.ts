import type { BookingType, ID, OrderStatus, PaymentMethod } from './common';

export interface PaymentProof {
  uri: string;
  uploadedAt: string;
  note?: string;
}

export interface TrackingPoint {
  latitude: number;
  longitude: number;
  updatedAt: string;
}

export interface Order {
  id: ID;
  queueNumber: number;
  customerId: ID;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerLatitude: number;
  customerLongitude: number;
  partnerId: ID;
  partnerName: string;
  serviceId: ID;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  bookingType: BookingType;
  date: string;
  time: string;
  therapistId?: ID;
  therapistName?: string;
  transportFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentProof?: PaymentProof;
  status: OrderStatus;
  rejectionReason?: string;
  tracking?: TrackingPoint;
  etaMinutes?: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface OrderDraft {
  partnerId: ID;
  serviceId: ID;
  bookingType: BookingType;
  date: string;
  time: string;
  address: string;
  therapistId?: string;
  paymentMethod: PaymentMethod;
}
