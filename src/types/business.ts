import type { ID, ServiceCategory, ServiceMode } from './common';

export interface BusinessHours {
  open: string;
  close: string;
  days: string[];
}

export interface PartnerProfile {
  id: ID;
  ownerId: ID;
  ownerName: string;
  name: string;
  category: ServiceCategory;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  hours: BusinessHours;
  serviceModes: ServiceMode[];
  homeServiceRadiusKm: number;
  transportFee: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  photoUri?: string;
  documentUris: string[];
  verificationStatus: 'menunggu' | 'disetujui' | 'ditolak';
  rejectionReason?: string;
  createdAt: string;
}

export interface ServiceItem {
  id: ID;
  partnerId: ID;
  name: string;
  category: ServiceCategory;
  description: string;
  price: number;
  durationMinutes: number;
  modes: ('onsite' | 'home')[];
  photoUri?: string;
}

export interface Therapist {
  id: ID;
  partnerId: ID;
  name: string;
  phone: string;
  specialization: string;
  latitude?: number;
  longitude?: number;
  availableDays: string[];
  availableTimes: string[];
}

export interface Review {
  id: ID;
  partnerId: ID;
  orderId: ID;
  customerId: ID;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
