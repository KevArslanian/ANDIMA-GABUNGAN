import { ACTIVITY_ACTIONS, sanitizeActivityDescription } from '@/modules/mid/lib/activity';
import { getClientIp } from '@/modules/mid/lib/get-client-ip';
import { getModuleUser } from '@/lib/module-access';
import { getPrisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';

// Log Activity bersama (tabel b1_activity, dibaca SMKI). Dipakai modul MID/SMKI di web gabungan.
// User diambil dari login HRMS (token Bearer dari klien atau cookie sesi), bukan Supabase admin.
export async function POST(request: Request) {
  let user;
  try {
    user = await getModuleUser(request);
  } catch {
    return Response.json({ error: 'Database sedang sibuk.', code: 'ACTIVITY_DB_UNAVAILABLE' }, { status: 503 });
  }
  if (!user) return Response.json({ error: 'Tidak terautentikasi.', code: 'ACTIVITY_TOKEN_INVALID' }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return Response.json({ error: 'JSON tidak valid.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || !('action' in body) || !('description' in body)
    || !ACTIVITY_ACTIONS.some((action) => action === body.action)
    || typeof body.description !== 'string' || !body.description.trim() || body.description.length > 500) {
    return Response.json({ error: 'Action atau description tidak valid (maksimal 500 karakter).' }, { status: 400 });
  }
  // logoutScope (Supabase admin signOut) tidak dipakai lagi: logout ditangani sesi HRMS di klien.

  try {
    await getPrisma().$executeRaw`
      INSERT INTO public.b1_activity (id, created_at, user_id, register_id, action, description, ip_address, user_agent)
      VALUES (gen_random_uuid(), now(), ${user.authUserId}::uuid, ${user.registerId}::uuid, ${body.action},
        ${sanitizeActivityDescription(body.description)}, ${getClientIp(request.headers)}::inet, ${request.headers.get('user-agent')})
    `;
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    console.error('Gagal mencatat Log Activity di server.', { databaseCode: typeof code === 'string' ? code : undefined });
    return Response.json({ error: 'Gagal mencatat aktivitas.', code: 'ACTIVITY_INSERT_ERROR' }, { status: 500 });
  }
}
