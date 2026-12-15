import { NextRequest, NextResponse } from "next/server";
import { checkOrigin } from "@/modules/ccr/lib/server/http";
import { AUTH_COOKIE } from "@/lib/db/config";
import { getModuleUser } from "@/lib/module-access";
import { closeLogin } from "@/lib/login-log";

// Logout dari CCR di web gabungan = logout sesi HRMS (satu login untuk semua modul) + catat di Log Login.
export async function POST(request: NextRequest) {
  const originError = checkOrigin(request);
  if (originError) return originError;
  try {
    const user = await getModuleUser(request);
    if (user) await closeLogin(user.registerId);
  } catch {
    // Pencatatan Log Login tidak boleh menghalangi logout.
  }
  const response = NextResponse.json({ data: { success: true } }, { headers: { "Cache-Control": "no-store" } });
  // Cookie sesi HRMS bisa terpecah (nama.0, nama.1, ...) oleh @supabase/ssr.
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name === AUTH_COOKIE || cookie.name.startsWith(`${AUTH_COOKIE}.`)) response.cookies.delete(cookie.name);
  }
  response.cookies.delete("auth_token");
  response.cookies.delete("session_token");
  return response;
}
