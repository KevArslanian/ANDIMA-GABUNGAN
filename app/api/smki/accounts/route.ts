import { randomUUID } from 'node:crypto';
import { checkModuleAccess } from '@/lib/module-access';
import { getPrisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';

const headers = { 'Cache-Control': 'private, no-store' };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AccountRow = {
  id: string;
  employee_id: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  departement_id: string | null;
  position_id: string | null;
  employment_status: string | null;
  is_active: boolean | null;
  created_at: string;
};

// Account Maintain SMKI: daftar semua akun (khusus modul IT). Password tidak pernah dikirim.
export async function GET(request: Request) {
  const access = await checkModuleAccess(request, 'it');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });
  try {
    const rows = await getPrisma().$queryRaw<AccountRow[]>`
      SELECT id, employee_id, full_name, email, phone, departement_id, position_id,
        employment_status::text, is_active, created_at::text
      FROM public.b2_register
      ORDER BY created_at DESC NULLS LAST
    `;
    return Response.json(rows, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}

type CreateBody = {
  employee_id?: unknown;
  full_name?: unknown;
  email?: unknown;
  phone?: unknown;
  departement_id?: unknown;
  position_id?: unknown;
  employment_status?: unknown;
  password?: unknown;
};

const text = (value: unknown, max: number) => (typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : null);

// Buat akun karyawan baru dari SMKI. Di SMKI asli baris ini ditulis dari browser dengan password teks biasa;
// di web gabungan ditulis server dan password di-hash bcrypt. auth_user_id = id, jadi akun langsung bisa login HRMS.
export async function POST(request: Request) {
  const access = await checkModuleAccess(request, 'it');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });

  const body = (await request.json().catch(() => null)) as CreateBody | null;
  const email = text(body?.email, 100)?.toLowerCase() ?? null;
  const fullName = text(body?.full_name, 100);
  const password = typeof body?.password === 'string' ? body.password : '';
  const departmentId = typeof body?.departement_id === 'string' && uuidPattern.test(body.departement_id) ? body.departement_id : null;
  const positionId = typeof body?.position_id === 'string' && uuidPattern.test(body.position_id) ? body.position_id : null;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName || password.length < 8 || password.length > 72
    || !departmentId || !positionId) {
    return Response.json({ error: 'Data akun belum lengkap atau tidak valid.' }, { status: 400, headers });
  }

  const id = randomUUID();
  try {
    await getPrisma().$executeRaw`
      INSERT INTO public.b2_register
        (id, auth_user_id, employee_id, full_name, email, phone, departement_id, position_id, employment_status, password, is_active)
      VALUES (${id}::uuid, ${id}::uuid, ${text(body?.employee_id, 50)}, ${fullName}, ${email}, ${text(body?.phone, 30)},
        ${departmentId}::uuid, ${positionId}::uuid, ${text(body?.employment_status, 30)}, crypt(${password}, gen_salt('bf')), true)
    `;
    return Response.json({ id }, { status: 201, headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/unique|duplicate|23505/i.test(message)) {
      return Response.json({ error: 'Email atau ID karyawan sudah terdaftar.', code: '23505' }, { status: 409, headers });
    }
    console.error('[SMKI] gagal membuat akun:', message);
    return Response.json({ error: 'Akun gagal dibuat.' }, { status: 503, headers });
  }
}
