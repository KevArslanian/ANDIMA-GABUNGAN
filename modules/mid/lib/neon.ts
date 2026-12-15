// MID di web gabungan: query laporan memakai Prisma & pool database HRMS (lib/db), bukan klien Neon/Aiven terpisah.
import type { Prisma } from '@/lib/generated/prisma/client';
import { getPrisma } from '@/lib/db/prisma';

export function getNeonDatabase() {
  return getPrisma();
}

/** Jalankan query laporan dalam transaksi baca-saja (sama seperti MID asli). */
export async function readNeon<T>(
  query: (transaction: Prisma.TransactionClient) => Promise<T>,
  options: { maxWait?: number; timeout?: number } = {},
) {
  return getPrisma().$transaction(async (transaction) => {
    await transaction.$executeRaw`SET TRANSACTION READ ONLY`;
    return query(transaction);
  }, options);
}
