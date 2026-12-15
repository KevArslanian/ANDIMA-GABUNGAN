import { getModuleUser } from "@/lib/module-access";

export const runtime = "nodejs";

// Modul yang boleh dibuka akun login (dipakai halaman login untuk menolak akun tanpa modul, mis. akun IT/SMKI).
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const user = await getModuleUser(request);
    if (!user) return Response.json({ error: "Sesi login tidak ditemukan." }, { status: 401, headers });
    return Response.json({ modules: user.modules }, { headers });
  } catch {
    return Response.json({ error: "Database sedang sibuk." }, { status: 503, headers });
  }
}
