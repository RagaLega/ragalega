import { queryWhere, upsert } from '../repositories/store';
import type { Review } from '../types/business';

export async function addReview(input: {
  partnerId: string;
  orderId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<Review> {
  if (input.rating < 1 || input.rating > 5) {
    throw new Error('Rating harus antara 1 sampai 5.');
  }
  if (await hasReviewedOrder(input.orderId)) {
    throw new Error('Pesanan ini sudah memiliki ulasan.');
  }
  const review: Review = {
    ...input,
    id: `review_${input.orderId}`,
    createdAt: new Date().toISOString(),
  };
  await upsert('reviews', review);
  return review;
}

export async function listPartnerReviews(partnerId: string): Promise<Review[]> {
  const reviews = await queryWhere<Review>('reviews', [{ field: 'partnerId', value: partnerId }]);
  return reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function averageRating(partnerId: string): Promise<number> {
  const reviews = await listPartnerReviews(partnerId);
  if (reviews.length === 0) {
    return 0;
  }
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}

export async function hasReviewedOrder(orderId: string): Promise<boolean> {
  const reviews = await queryWhere<Review>('reviews', [{ field: 'orderId', value: orderId }]);
  return reviews.length > 0;
}
