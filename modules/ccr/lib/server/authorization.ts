import "server-only";

import { isCcrManagerPosition } from "@/lib/landing-modules";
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
    // Web gabungan: CCR hanya untuk manager FAT (kode -MGR) dan Director of Finance (DIR-FAT), yang di CCR
    // diperlakukan sebagai MANAGEMENT walaupun resolved_role di b2_register masih STAFF.
    // Jabatan & departemen selalu dibaca untuk menentukan hal ini.
    const [pos, dept] = await Promise.all([
      reg.positionId
        ? prisma.d3Position.findUnique({ where: { id: reg.positionId } }).catch(() => null)
        : Promise.resolve(null),
      reg.departmentId
        ? prisma.d3Department.findUnique({ where: { id: reg.departmentId } }).catch(() => null)
        : Promise.resolve(null),
    ]);
    const isCcrManager = isCcrManagerPosition(pos?.code ?? null, dept?.code ?? null);
    if (options.includeOrgDetails !== false) {
      positionTitle = pos?.title ?? null;
      departmentName = dept?.name ?? null;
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
      resolved_role: isCcrManager ? "MANAGEMENT" : role(reg.resolvedRole),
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
