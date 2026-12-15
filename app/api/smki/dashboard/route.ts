import { NextResponse } from 'next/server';
import { readNeon } from '@/modules/mid/lib/neon';
import { checkModuleAccess } from '@/lib/module-access';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'private, no-store' };
type Row = Record<string, unknown>;

// Dashboard SMKI: akun terdaftar + kandidat diterima (D2) yang belum punya akun. Khusus modul IT.
export async function GET(request: Request) {
  const access = await checkModuleAccess(request, 'it');
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status, headers: NO_STORE });
  try {
    const data = await readNeon(async (tx) => ({
      registered: await tx.$queryRaw<Row[]>`
        SELECT id, employee_id, full_name, email, departement_id, position_id, is_active, created_at::text
        FROM public.b2_register ORDER BY created_at DESC NULLS LAST
      `,
      accepted: await tx.$queryRaw<Row[]>`
        SELECT application_id, full_name, email, phone_number, position_title, employment_type::text, employment_type_label
        FROM public.d2_accepted_employees
      `,
    }));
    return NextResponse.json(data, { headers: NO_STORE });
  } catch (error) {
    console.error('Gagal membaca dashboard SMKI.', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Gagal mengambil data dashboard SMKI.' }, { status: 503, headers: NO_STORE });
  }
}
