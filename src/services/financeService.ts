import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { queryWhere, upsert } from '../repositories/store';
import type { FinanceTransaction } from '../types/finance';
import type { Order } from '../types/order';
import { createId } from '../utils/id';
import { formatDate } from '../utils/format';

export async function recordOrderFinance(order: Order): Promise<void> {
  const transactions = await queryWhere<FinanceTransaction>('transactions', [
    { field: 'partnerId', value: order.partnerId },
    { field: 'orderId', value: order.id },
  ]);
  if (transactions.length > 0) {
    return;
  }
  const transaction: FinanceTransaction = {
    id: createId('trx'),
    partnerId: order.partnerId,
    orderId: order.id,
    customerName: order.customerName,
    serviceName: order.serviceName,
    date: order.completedAt ?? order.updatedAt,
    amount: order.total,
    paymentMethod: order.paymentMethod,
    proofUri: order.paymentProof?.uri,
    status: 'pendapatan',
    category: 'Pesanan selesai',
  };
  await upsert('transactions', transaction);
}

export async function syncOrderProof(order: Order): Promise<void> {
  const transactions = await queryWhere<FinanceTransaction>('transactions', [
    { field: 'partnerId', value: order.partnerId },
    { field: 'orderId', value: order.id },
  ]);
  await Promise.all(
    transactions.map((transaction) =>
      upsert('transactions', {
        ...transaction,
        proofUri: order.paymentProof?.uri ?? transaction.proofUri,
      }),
    ),
  );
}

export async function addExpense(input: {
  partnerId: string;
  amount: number;
  category: string;
  note?: string;
  proofUri?: string;
}): Promise<FinanceTransaction> {
  const transaction: FinanceTransaction = {
    id: createId('trx'),
    partnerId: input.partnerId,
    orderId: '-',
    customerName: '-',
    serviceName: input.category,
    date: new Date().toISOString(),
    amount: input.amount,
    paymentMethod: 'tunai',
    proofUri: input.proofUri,
    status: 'pengeluaran',
    category: input.category,
    note: input.note,
  };
  await upsert('transactions', transaction);
  return transaction;
}

export async function listPartnerFinance(partnerId: string): Promise<FinanceTransaction[]> {
  const transactions = await queryWhere<FinanceTransaction>('transactions', [
    { field: 'partnerId', value: partnerId },
  ]);
  return transactions.sort((a, b) => b.date.localeCompare(a.date));
}

export function summarizeFinance(transactions: FinanceTransaction[]): {
  income: number;
  expense: number;
  balance: number;
} {
  const income = transactions
    .filter((item) => item.status === 'pendapatan')
    .reduce((sum, item) => sum + item.amount, 0);
  const expense = transactions
    .filter((item) => item.status === 'pengeluaran')
    .reduce((sum, item) => sum + item.amount, 0);
  return { income, expense, balance: income - expense };
}

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

async function shareFile(file: File): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri);
  }
}

export async function exportFinanceExcel(
  partnerName: string,
  transactions: FinanceTransaction[],
): Promise<void> {
  const header = 'Tanggal;Jenis;Kategori;Pelanggan;Layanan;Metode;Jumlah;Bukti';
  const rows = transactions.map((item) =>
    [
      formatDate(item.date),
      item.status,
      item.category,
      item.customerName,
      item.serviceName,
      item.paymentMethod,
      item.amount,
      item.proofUri ?? '-',
    ]
      .map((value) => csvEscape(String(value)))
      .join(';'),
  );
  const file = new File(Paths.document, `laporan-${partnerName.replace(/\s+/g, '-').toLowerCase()}.csv`);
  await file.write([header, ...rows].join('\n'));
  await shareFile(file);
}

export async function exportFinanceWord(
  partnerName: string,
  transactions: FinanceTransaction[],
): Promise<void> {
  const rows = transactions
    .map(
      (item) =>
        `<tr><td>${formatDate(item.date)}</td><td>${item.status}</td><td>${item.category}</td><td>${item.customerName}</td><td>${item.serviceName}</td><td>${item.amount}</td></tr>`,
    )
    .join('');
  const html = `<html><head><meta charset="utf-8"><title>Laporan ${partnerName}</title></head><body><h1>Laporan Keuangan ${partnerName}</h1><table border="1"><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Pelanggan</th><th>Layanan</th><th>Jumlah</th></tr>${rows}</table></body></html>`;
  const file = new File(Paths.document, `laporan-${partnerName.replace(/\s+/g, '-').toLowerCase()}.html`);
  await file.write(html);
  await shareFile(file);
}
