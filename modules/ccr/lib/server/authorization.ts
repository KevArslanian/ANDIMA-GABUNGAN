import "server-only";

import { prisma } from "@/modules/ccr/lib/prisma";

export type CcrRole = "STAFF" | "MANAGEMENT";

export type CcrProfile = {
  auth_user_id: string;
  employee_id: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  position_id: string | null;
  department_id: string | null;
  position_title: string | null;
  position_code: string | null;
  department_name: string | null;
  registration_status: string;
  resolved_role: CcrRole | null;
  is_active: boolean;
};

function role(value: unknown): CcrRole | null {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (normalized === "MANAGEMENT" || normalized === "MANAGER") return "MANAGEMENT";
  if (normalized === "STAFF") return "STAFF";
  return null;
}

export async function getCcrProfile(
  _client: unknown,
  userId: string,
  options: { includeOrgDetails?: boolean } = {},
): Promise<CcrProfile | null> {
  try {
    const reg = await prisma.b2Register.findFirst({
      where: {
        OR: [{ authUserId: userId }, { id: userId }],
      },
    });
    if (!reg) return null;

    let positionTitle: string | null = null;
    let departmentName: string | null = null;
    // Web gabungan: jabatan selalu dibaca untuk menentukan Direktur (DIR-*), yang di CCR diperlakukan sebagai MANAGEMENT
    // (sama seperti di CRM: Direktur memakai tampilan manajer). Tanpa ini card Finance Direktur berakhir di halaman ditolak.
    const pos = reg.positionId
      ? await prisma.d3Position.findUnique({ where: { id: reg.positionId } }).catch(() => null)
      : null;
    const isDirector = String(pos?.code ?? "").trim().toUpperCase().startsWith("DIR-");
    if (options.includeOrgDetails !== false) {
      positionTitle = pos?.title ?? null;
      if (reg.departmentId) {
        const dept = await prisma.d3Department.findUnique({ where: { id: reg.departmentId } }).catch(() => null);
        departmentName = dept?.name ?? null;
      }
    }
    return {
      auth_user_id: reg.authUserId || reg.id || userId,
      employee_id: reg.employeeId,
      full_name: reg.fullName,
      email: reg.email,
      phone: reg.phone,
      position_id: reg.positionId,
      department_id: reg.departmentId,
      position_title: positionTitle,
      position_code: pos?.code ?? null,
      department_name: departmentName,
      registration_status: reg.registrationStatus,
      resolved_role: isDirector ? "MANAGEMENT" : role(reg.resolvedRole),
      is_active: Boolean(reg.isActive),
    };
  } catch {
    return null;
  }
}

export function isProvisionedCcr(profile: CcrProfile | null): profile is CcrProfile & { resolved_role: "MANAGEMENT" } {
  return Boolean(
    profile &&
      profile.is_active &&
      ["APPROVED", "PROVISIONED"].includes(profile.registration_status) &&
      profile.resolved_role === "MANAGEMENT"
  );
}

export function canUpload(profile: CcrProfile | null) {
  return isProvisionedCcr(profile);
}

export function canManage(profile: CcrProfile | null) {
  return isProvisionedCcr(profile);
}

export function canUseCcr(profile: CcrProfile | null) {
  return isProvisionedCcr(profile);
}
