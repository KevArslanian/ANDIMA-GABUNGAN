import { readNeon } from '@/modules/mid/lib/neon';
import { checkModuleAccess } from '@/lib/module-access';

export const runtime = 'nodejs';

// Issue Board MID (gabungan issue CRM, CCR, HRMS). Akses: login HRMS + modul MID.
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const access = await checkModuleAccess(request, 'mid');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });

  try {
    const data = await readNeon((tx) => tx.$queryRaw`
      SELECT reference_code, issue, description, note, date, status, priority, due_date, pic_id, pic_name, source
      FROM public.b1_vw_universal_issue
      ORDER BY date DESC NULLS FIRST
    `);
    return Response.json({ data }, { headers });
  } catch (error) {
    console.error('[MID] Issue Board gagal dimuat:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Data Issue Board gagal dimuat.' }, { status: 500, headers });
  }
}
