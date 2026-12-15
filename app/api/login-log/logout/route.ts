import { getModuleUser } from '@/lib/module-access';
import { closeLogin } from '@/lib/login-log';

export const runtime = 'nodejs';

// Catat waktu logout di Log Login. Dipanggil sebelum sesi HRMS dihapus di klien.
export async function POST(request: Request) {
  try {
    const user = await getModuleUser(request);
    if (!user) return Response.json({ error: 'Tidak terautentikasi.' }, { status: 401 });
    return Response.json({ success: true, logged: await closeLogin(user.registerId) });
  } catch {
    // Riwayat login tidak boleh menghalangi proses logout utama.
    console.error('Endpoint pencatatan logout Log Login gagal.');
    return Response.json({ success: true, logged: false });
  }
}
