import { createId } from '../utils/id';
import { getById, getAll, queryWhere, remove, upsert } from '../repositories/store';
import type { ServiceCategory, ServiceMode } from '../types/common';
import type { BusinessHours, PartnerProfile, Review, ServiceItem, Therapist } from '../types/business';

export interface PartnerSearchFilters {
  query?: string;
  category?: ServiceCategory | 'semua';
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  maxDistanceKm?: number;
  userLocation?: { latitude: number; longitude: number };
}

export async function listPartners(filters: PartnerSearchFilters = {}): Promise<PartnerProfile[]> {
  const partners = await getAll<PartnerProfile>('partners');
  const services = await getAll<ServiceItem>('services');
  const reviews = await getAll<Review>('reviews');

  return partners
    .filter((partner) => partner.verificationStatus === 'disetujui')
    .filter((partner) => {
      if (!filters.query) {
        return true;
      }
      const needle = filters.query.toLowerCase();
      const partnerServices = services.filter((service) => service.partnerId === partner.id);
      return (
        partner.name.toLowerCase().includes(needle) ||
        partner.address.toLowerCase().includes(needle) ||
        partnerServices.some((service) => service.name.toLowerCase().includes(needle))
      );
    })
    .filter((partner) => !filters.category || filters.category === 'semua' || partner.category === filters.category)
    .filter((partner) => {
      if (!filters.minPrice && !filters.maxPrice) {
        return true;
      }
      const prices = services
        .filter((service) => service.partnerId === partner.id)
        .map((service) => service.price);
      return prices.some(
        (price) =>
          (!filters.minPrice || price >= filters.minPrice) &&
          (!filters.maxPrice || price <= filters.maxPrice),
      );
    })
    .filter((partner) => {
      if (!filters.minRating) {
        return true;
      }
      const ratings = reviews.filter((review) => review.partnerId === partner.id);
      if (ratings.length === 0) {
        return false;
      }
      const average = ratings.reduce((sum, review) => sum + review.rating, 0) / ratings.length;
      return average >= filters.minRating;
    });
}

export async function getPartner(id: string): Promise<PartnerProfile | null> {
  return getById<PartnerProfile>('partners', id);
}

export async function getServices(partnerId: string): Promise<ServiceItem[]> {
  return queryWhere<ServiceItem>('services', [{ field: 'partnerId', value: partnerId }]);
}

export async function getTherapists(partnerId: string): Promise<Therapist[]> {
  return queryWhere<Therapist>('therapists', [{ field: 'partnerId', value: partnerId }]);
}

export async function savePartner(partner: PartnerProfile): Promise<void> {
  await upsert('partners', partner);
}

export async function createPartner(input: {
  id?: string;
  ownerId: string;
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
}): Promise<PartnerProfile> {
  const partner: PartnerProfile = {
    ...input,
    id: input.id ?? createId('partner'),
    verificationStatus: 'menunggu',
    createdAt: new Date().toISOString(),
  };
  await savePartner(partner);
  return partner;
}

export async function saveService(service: ServiceItem): Promise<void> {
  await upsert('services', service);
}

export async function deleteService(id: string): Promise<void> {
  await remove('services', id);
}

export async function saveTherapist(therapist: Therapist): Promise<void> {
  await upsert('therapists', therapist);
}

export async function deleteTherapist(id: string): Promise<void> {
  await remove('therapists', id);
}

export async function deletePartnerRegistration(partnerId: string): Promise<void> {
  const [services, therapists] = await Promise.all([
    getServices(partnerId),
    getTherapists(partnerId),
  ]);
  await Promise.all([
    ...services.map((service) => deleteService(service.id)),
    ...therapists.map((therapist) => deleteTherapist(therapist.id)),
    remove('partners', partnerId),
  ]);
}

export async function setPartnerVerification(
  partnerId: string,
  status: 'disetujui' | 'ditolak',
  reason?: string,
): Promise<void> {
  const partner = await getPartner(partnerId);
  if (!partner) {
    return;
  }
  await savePartner({
    ...partner,
    verificationStatus: status,
    rejectionReason: status === 'ditolak' ? reason : undefined,
  });
}
