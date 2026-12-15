// CCR di web gabungan: Prisma Client CCR (nama model camelCase dari repo Andima-CCR) di atas pool database HRMS
// (lib/db/pool.ts), jadi satu koneksi Aiven dan satu batas pool untuk semua modul.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/modules/ccr/generated/prisma/client";
import { getPool } from "@/lib/db/pool";

const globalForPrisma = globalThis as unknown as { __ccrPrisma?: PrismaClient };

function createPrismaClient() {
  return new PrismaClient({
    adapter: new PrismaPg(getPool()),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    globalForPrisma.__ccrPrisma ??= createPrismaClient();
    const client = globalForPrisma.__ccrPrisma;
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
