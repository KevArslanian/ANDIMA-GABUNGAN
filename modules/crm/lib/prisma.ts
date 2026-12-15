// CRM di web gabungan: memakai Prisma Client & pool database HRMS (lib/db/prisma.ts, satu database Aiven).
// Model CRM (a1_*, a2_*, a3_*, job_*) sudah digabung ke prisma/schema.prisma.
import { getPrisma } from "@/lib/db/prisma";
import type { PrismaClient } from "@/lib/generated/prisma/client";

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
