import { getModuleUser } from '@/lib/module-access';
import { logLogin } from '@/lib/login-log';

export const runtime = 'nodejs';

// Dipanggil halaman login HRMS setelah login berhasil: catat ke Log Login (b3_log_login, dibaca SMKI).
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const user = await getModuleUser(request);
    if (!user) return new Response(null, { status: 401, headers });
    const id = await logLogin(user.registerId);
    if (!id) return new Response(null, { status: 409, headers });
    return Response.json({ id }, { status: 201, headers });
  } catch {
    console.error('Gagal mencatat Log Login.');
    return new Response(null, { status: 503, headers });
  }
}
