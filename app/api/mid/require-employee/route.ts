import { readNeon } from '@/modules/mid/lib/neon';
import { checkModuleAccess } from '@/lib/module-access';

export const runtime = 'nodejs';

// Kebutuhan karyawan (view b2_vw_require_employee). Akses: login HRMS + modul MID.
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const access = await checkModuleAccess(request, 'mid');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });

  try {
    const data = await readNeon((tx) => tx.$queryRaw`
      SELECT position, department, status, description
      FROM public.b2_vw_require_employee
    `);
    return Response.json({ data }, { headers });
  } catch (error) {
    console.error('[MID] Require Employee gagal dimuat:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Data Require Employee gagal dimuat.' }, { status: 500, headers });
  }
}
