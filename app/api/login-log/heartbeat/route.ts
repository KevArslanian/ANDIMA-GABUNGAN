import { getModuleUser } from '@/lib/module-access';
import { heartbeatLogin } from '@/lib/login-log';

export const runtime = 'nodejs';

// Tanda sesi masih aktif (Log Login SMKI menganggap logout bila tidak ada heartbeat > 1 menit).
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const user = await getModuleUser(request);
    if (!user) return Response.json({ error: 'Tidak terautentikasi.' }, { status: 401, headers });
    const logged = await heartbeatLogin(user.registerId, request.headers.get('x-resume-login-session') === 'true');
    return Response.json({ success: true, logged }, { headers });
  } catch {
    // Heartbeat bersifat best-effort; database sibuk tidak boleh mengganggu halaman.
    return Response.json({ success: true, logged: false }, { headers });
  }
}
