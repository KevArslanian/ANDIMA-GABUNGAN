import { checkModuleAccess } from '@/lib/module-access';
import { getPrisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';

const headers = { 'Cache-Control': 'private, no-store' };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isForeignKeyError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /23503|23001|foreign key|P2003/i.test(message);
}

// Aktif/nonaktifkan akun (Account Maintain SMKI). Khusus modul IT.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await checkModuleAccess(request, 'it');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });
  const { id } = await params;
  if (!uuidPattern.test(id)) return Response.json({ error: 'ID akun tidak valid.' }, { status: 400, headers });

  const body = (await request.json().catch(() => null)) as { is_active?: unknown } | null;
  if (typeof body?.is_active !== 'boolean') return Response.json({ error: 'is_active wajib boolean.' }, { status: 400, headers });
  if (id === access.user.registerId && body.is_active === false) {
    return Response.json({ error: 'Akun sendiri tidak dapat dinonaktifkan.' }, { status: 409, headers });
  }
  try {
    const affected = await getPrisma().$executeRaw`
      UPDATE public.b2_register SET is_active = ${body.is_active} WHERE id = ${id}::uuid
    `;
    if (affected !== 1) return Response.json({ error: 'Akun tidak ditemukan.' }, { status: 404, headers });
    return Response.json({ id, is_active: body.is_active }, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}

// Hapus akun permanen (Account Maintain SMKI). Ditolak bila masih dipakai data lain (KPI, absensi, dll.).
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await checkModuleAccess(request, 'it');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });
  const { id } = await params;
  if (!uuidPattern.test(id)) return Response.json({ error: 'ID akun tidak valid.' }, { status: 400, headers });
  if (id === access.user.registerId) return Response.json({ error: 'Akun sendiri tidak dapat dihapus.' }, { status: 409, headers });
  try {
    const affected = await getPrisma().$executeRaw`DELETE FROM public.b2_register WHERE id = ${id}::uuid`;
    if (affected !== 1) return Response.json({ error: 'Akun tidak ditemukan.' }, { status: 404, headers });
    return Response.json({ ok: true, id }, { headers });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return Response.json({ code: '23503', message: 'Akun masih digunakan oleh data lain.' }, { status: 409, headers });
    }
    return new Response(null, { status: 503, headers });
  }
}
