import type { ID, PaymentMethod } from './common';

export interface FinanceTransaction {
  id: ID;
  partnerId: ID;
  orderId: ID;
  customerName: string;
  serviceName: string;
  date: string;
  amount: number;
  paymentMethod: PaymentMethod;
  proofUri?: string;
  status: 'pendapatan' | 'pengeluaran';
  category: string;
  note?: string;
}
