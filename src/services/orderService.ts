import { getById, queryWhere, upsert } from '../repositories/store';
import { notifyLocal } from './notificationService';
import { getPartner, getServices, getTherapists } from './partnerService';
import { recordOrderFinance, syncOrderProof } from './financeService';
import type { ID, OrderStatus, PaymentMethod } from '../types/common';
import type { Order } from '../types/order';
import { createId } from '../utils/id';
import { distanceKm, isWithinRadius } from '../utils/geo';

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const ACTIVE_ORDER_STATUSES: OrderStatus[] = ['menunggu', 'diterima', 'dalam_perjalanan', 'tiba'];

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  menunggu: ['diterima', 'ditolak', 'dibatalkan'],
  diterima: ['dalam_perjalanan', 'dibatalkan'],
  dalam_perjalanan: ['tiba', 'dibatalkan'],
  tiba: ['selesai', 'dibatalkan'],
  selesai: [],
  dibatalkan: [],
  ditolak: [],
};

export interface CreateOrderInput {
  customerId: ID;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerLatitude: number;
  customerLongitude: number;
  partnerId: ID;
  serviceId: ID;
  bookingType: 'onsite' | 'home';
  date: string;
  time: string;
  therapistId?: ID;
  paymentMethod: PaymentMethod;
}

function dayName(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  return DAY_NAMES[parsed.getDay()];
}

export async function validateOrder(input: CreateOrderInput): Promise<string | undefined> {
  if (!input.customerAddress.trim()) {
    return 'Alamat tujuan wajib diisi.';
  }
  if (!input.date || !input.time) {
    return 'Tanggal dan waktu wajib dipilih.';
  }
  const partner = await getPartner(input.partnerId);
  const service = (await getServices(input.partnerId)).find((item) => item.id === input.serviceId);
  if (!partner || !service) {
    return 'Layanan tidak ditemukan.';
  }
  if (!service.modes.includes(input.bookingType)) {
    return 'Layanan tidak tersedia untuk jenis pesanan ini.';
  }
  if (!partner.hours.days.includes(dayName(input.date))) {
    return 'Mitra tidak buka pada tanggal tersebut.';
  }
  if (input.time < partner.hours.open || input.time > partner.hours.close) {
    return `Pemesanan hanya tersedia pukul ${partner.hours.open} - ${partner.hours.close}.`;
  }
  if (input.bookingType === 'home') {
    if (!partner.serviceModes.includes('home')) {
      return 'Mitra tidak menyediakan Home Service.';
    }
    const within = isWithinRadius(
      { latitude: partner.latitude, longitude: partner.longitude },
      { latitude: input.customerLatitude, longitude: input.customerLongitude },
      partner.homeServiceRadiusKm,
    );
    if (!within) {
      return `Alamat di luar radius ${partner.homeServiceRadiusKm} km dari lokasi usaha.`;
    }
  }
  const therapists = await getTherapists(input.partnerId);
  if (input.therapistId) {
    const therapist = therapists.find((item) => item.id === input.therapistId);
    if (!therapist) {
      return 'Terapis tidak ditemukan.';
    }
    if (!therapist.availableDays.includes(dayName(input.date))) {
      return 'Terapis tidak tersedia pada tanggal tersebut.';
    }
    if (!therapist.availableTimes.includes(input.time)) {
      return 'Terapis tidak tersedia pada jam tersebut.';
    }
  }
  const sameSlot = await queryWhere<Order>('orders', [
    { field: 'partnerId', value: input.partnerId },
    { field: 'date', value: input.date },
  ]);
  const activeBookings = sameSlot.filter(
    (item) => item.time === input.time && ACTIVE_ORDER_STATUSES.includes(item.status),
  );
  if (input.therapistId) {
    if (activeBookings.some((item) => item.therapistId === input.therapistId)) {
      return 'Terapis sudah memiliki pesanan pada jam tersebut.';
    }
  } else {
    const availableTherapists = therapists.filter(
      (item) =>
        item.availableDays.includes(dayName(input.date)) && item.availableTimes.includes(input.time),
    );
    if (availableTherapists.length > 0 && activeBookings.length >= availableTherapists.length) {
      return 'Jadwal pada jam tersebut sudah penuh. Pilih jam lain.';
    }
  }
  return undefined;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const error = await validateOrder(input);
  if (error) {
    throw new Error(error);
  }
  const partner = await getPartner(input.partnerId);
  const service = (await getServices(input.partnerId)).find((item) => item.id === input.serviceId);
  if (!partner || !service) {
    throw new Error('Data mitra atau layanan tidak ditemukan.');
  }
  const orders = await queryWhere<Order>('orders', [
    { field: 'partnerId', value: input.partnerId },
    { field: 'date', value: input.date },
  ]);
  const therapist = input.therapistId
    ? (await getTherapists(input.partnerId)).find((item) => item.id === input.therapistId)
    : undefined;
  const transportFee = input.bookingType === 'home' ? partner.transportFee : 0;
  const now = new Date().toISOString();
  const order: Order = {
    id: createId('order'),
    queueNumber: orders.filter((item) => item.partnerId === input.partnerId && item.date === input.date).length + 1,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerAddress: input.customerAddress,
    customerLatitude: input.customerLatitude,
    customerLongitude: input.customerLongitude,
    partnerId: input.partnerId,
    partnerName: partner.name,
    serviceId: input.serviceId,
    serviceName: service.name,
    servicePrice: service.price,
    durationMinutes: service.durationMinutes,
    bookingType: input.bookingType,
    date: input.date,
    time: input.time,
    therapistId: therapist?.id,
    therapistName: therapist?.name,
    transportFee,
    total: service.price + transportFee,
    paymentMethod: input.paymentMethod,
    status: 'menunggu',
    createdAt: now,
    updatedAt: now,
  };
  await upsert('orders', order);
  void notifyLocal('Pesanan baru', `${order.customerName} memesan ${order.serviceName} di ${order.partnerName}.`).catch(() => undefined);
  return order;
}

export async function getOrder(id: ID): Promise<Order | null> {
  return getById<Order>('orders', id);
}

export async function listCustomerOrders(customerId: ID): Promise<Order[]> {
  const orders = await queryWhere<Order>('orders', [{ field: 'customerId', value: customerId }]);
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listPartnerOrders(partnerId: ID): Promise<Order[]> {
  const orders = await queryWhere<Order>('orders', [{ field: 'partnerId', value: partnerId }]);
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateOrderStatus(
  id: ID,
  status: OrderStatus,
  options: { therapistId?: ID; reason?: string } = {},
): Promise<Order> {
  const order = await getOrder(id);
  if (!order) {
    throw new Error('Pesanan tidak ditemukan.');
  }
  if (!ALLOWED_TRANSITIONS[order.status].includes(status)) {
    throw new Error(`Status ${order.status} tidak dapat diubah menjadi ${status}.`);
  }
  const now = new Date().toISOString();
  let therapistName = order.therapistName;
  if (options.therapistId) {
    const therapist = (await getTherapists(order.partnerId)).find(
      (item) => item.id === options.therapistId,
    );
    therapistName = therapist?.name;
  }
  const updated: Order = {
    ...order,
    status,
    therapistId: options.therapistId ?? order.therapistId,
    therapistName: therapistName ?? order.therapistName,
    rejectionReason: status === 'ditolak' ? options.reason : order.rejectionReason,
    updatedAt: now,
    completedAt: status === 'selesai' ? now : order.completedAt,
    tracking: status === 'selesai' || status === 'dibatalkan' ? undefined : order.tracking,
    etaMinutes: status === 'selesai' || status === 'dibatalkan' ? undefined : order.etaMinutes,
  };
  await upsert('orders', updated);
  if (status === 'selesai') {
    void recordOrderFinance(updated).catch(() => undefined);
    void notifyLocal('Pesanan selesai', `Pesanan ${order.serviceName} telah selesai.`).catch(() => undefined);
  }
  if (status === 'diterima') {
    void notifyLocal('Pesanan diterima', `Pesanan ${order.serviceName} diterima mitra.`).catch(() => undefined);
  }
  return updated;
}

export async function uploadPaymentProof(id: ID, uri: string, note?: string): Promise<Order> {
  const order = await getOrder(id);
  if (!order) {
    throw new Error('Pesanan tidak ditemukan.');
  }
  const updated: Order = {
    ...order,
    paymentProof: { uri, uploadedAt: new Date().toISOString(), note },
    updatedAt: new Date().toISOString(),
  };
  await upsert('orders', updated);
  void syncOrderProof(updated).catch(() => undefined);
  return updated;
}

export async function updateTracking(
  id: ID,
  point: { latitude: number; longitude: number },
  etaMinutes?: number,
): Promise<Order | null> {
  const order = await getOrder(id);
  if (!order || order.bookingType !== 'home' || order.status === 'selesai' || order.status === 'dibatalkan') {
    return null;
  }
  const updated: Order = {
    ...order,
    tracking: { ...point, updatedAt: new Date().toISOString() },
    etaMinutes,
    updatedAt: new Date().toISOString(),
  };
  await upsert('orders', updated);
  return updated;
}

export function distanceToCustomer(order: Order): number | null {
  if (!order.tracking) {
    return null;
  }
  return distanceKm(
    order.tracking.latitude,
    order.tracking.longitude,
    order.customerLatitude,
    order.customerLongitude,
  );
}
