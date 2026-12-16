import "server-only";
// Sesi CCR di web gabungan: dari login HRMS (cookie sesi), menggantikan cookie auth_token (JWT_SECRET) CCR asli.
// Hanya akun modul Finance (manager FAT -MGR dan DIR-FAT, lib/landing-modules.ts). Hak di dalam CCR tetap aturan CCR:
// resolved_role (C1) dan jabatan FAT (C2).
import { getModuleUser } from "@/lib/module-access";
import { prisma } from "@/modules/ccr/lib/prisma";
import type { SessionPayload } from "@/modules/ccr/lib/server/auth";

export async function getCcrSession(): Promise<SessionPayload | null> {
  const user = await getModuleUser();
  if (!user || !user.modules.includes("finance")) return null;
  const register = await prisma.b2Register.findUnique({
    where: { id: user.registerId },
    select: { resolvedRole: true },
  });
  return {
    userId: user.authUserId,
    email: user.email,
    role: register?.resolvedRole || "STAFF",
    employeeId: user.employeeId,
    fullName: user.fullName,
  };
}
