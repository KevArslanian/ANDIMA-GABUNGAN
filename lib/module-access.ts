// Akses modul angkatan (HRMS, MID, SMKI, CRM, CCR) dari satu login HRMS.
// User dibaca dari header Authorization: Bearer <token HRMS> (kode lama tiap modul) atau dari cookie sesi,
// lalu modul yang boleh dibuka dihitung dari jabatan & departemen (lib/landing-modules.ts, aturan landing MID).
import { readAccessToken } from "@/lib/db/auth";
import { getPrisma } from "@/lib/db/prisma";
import { getLandingModules, type LandingModuleId } from "@/lib/landing-modules";
import { createClient } from "@/utils/supabase/server";

export type ModuleUser = {
  /** auth_user_id (id user login, sama dengan user.id di klien). */
  authUserId: string;
  /** b2_register.id */
  registerId: string;
  email: string;
  fullName: string;
  appRole: string | null;
  employeeId: string | null;
  positionId: string | null;
  positionCode: string | null;
  positionTitle: string | null;
  departmentId: string | null;
  departmentCode: string | null;
  departmentName: string | null;
  modules: LandingModuleId[];
};

function bearerToken(request?: Request) {
  return request?.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? null;
}

async function resolveAuthUserId(request?: Request): Promise<string | null> {
  const token = bearerToken(request);
  if (token) return readAccessToken(token)?.sub ?? null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** User login + modul yang boleh diakses. null = belum login atau akun tidak aktif. */
export async function getModuleUser(request?: Request): Promise<ModuleUser | null> {
  const authUserId = await resolveAuthUserId(request);
  if (!authUserId) return null;

  const account = await getPrisma().b2_register.findFirst({
    where: { auth_user_id: authUserId, is_active: true },
    select: {
      id: true,
      email: true,
      full_name: true,
      app_role: true,
      employee_id: true,
      position_id: true,
      departement_id: true,
      d3_positions: { select: { code: true, title: true } },
      d3_departments: { select: { code: true, name: true } },
    },
  });
  if (!account) return null;

  const positionCode = account.d3_positions?.code ?? null;
  const departmentCode = account.d3_departments?.code ?? null;
  return {
    authUserId,
    registerId: account.id,
    email: account.email ?? "",
    fullName: account.full_name?.trim() || account.email?.split("@")[0] || "Pengguna",
    appRole: (account.app_role as string | null) ?? null,
    employeeId: account.employee_id ?? null,
    positionId: account.position_id ?? null,
    positionCode,
    positionTitle: account.d3_positions?.title ?? null,
    departmentId: account.departement_id ?? null,
    departmentCode,
    departmentName: account.d3_departments?.name ?? null,
    modules: getLandingModules({ positionCode, departmentCode }),
  };
}

export type ModuleCheck =
  | { ok: true; user: ModuleUser }
  | { ok: false; status: 401 | 403 | 503; message: string };

/** Cek akses API modul. Gagal baca database = 503 (bukan dianggap ditolak). */
export async function checkModuleAccess(
  request: Request | undefined,
  module: LandingModuleId | readonly LandingModuleId[],
): Promise<ModuleCheck> {
  const allowed: readonly LandingModuleId[] = typeof module === "string" ? [module] : module;
  try {
    const user = await getModuleUser(request);
    if (!user) return { ok: false, status: 401, message: "Sesi login tidak ditemukan." };
    if (!allowed.some((id) => user.modules.includes(id))) return { ok: false, status: 403, message: "Akun ini tidak memiliki akses ke modul ini." };
    return { ok: true, user };
  } catch (error) {
    console.error(`[module-access] gagal memeriksa akses ${allowed.join("/")}:`, error instanceof Error ? error.message : error);
    return { ok: false, status: 503, message: "Database sedang sibuk. Coba lagi sebentar lagi." };
  }
}
