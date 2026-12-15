import { gzipSync } from 'node:zlib';
import { readNeon } from '@/modules/mid/lib/neon';
import { checkModuleAccess } from '@/lib/module-access';
import type { Prisma } from '@/lib/generated/prisma/client';

export const runtime = 'nodejs';

function historyResponse(request: Request, history: unknown, headers: Record<string, string>) {
  const responseHeaders = { ...headers, Vary: 'Accept-Encoding' };
  const acceptsGzip = request.headers.get('accept-encoding')?.split(',').some(
    (value) => /^\s*gzip(?:\s*;\s*q=(?!0(?:\.0*)?\s*$)[\d.]+)?\s*$/i.test(value),
  );
  if (!acceptsGzip) return Response.json(history, { headers: responseHeaders });
  return new Response(Uint8Array.from(gzipSync(JSON.stringify(history))), {
    headers: { ...responseHeaders, 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' },
  });
}

// Log login dianggap selesai 1 menit setelah heartbeat terakhir bila tidak ada catatan logout.
function readLogins(tx: Prisma.TransactionClient) {
  return tx.$queryRaw`
    WITH login_history AS (
      SELECT id, register_id, nama, email, position, departement, tanggal_login, waktu_login,
        tanggal_logout, waktu_logout, last_seen_at, CASE
        WHEN tanggal_logout IS NULL AND waktu_logout IS NULL
          AND last_seen_at <= now() - interval '1 minute'
        THEN (last_seen_at + interval '1 minute') AT TIME ZONE 'Asia/Jakarta'
      END AS inferred_logout
      FROM public.b3_log_login
    )
    SELECT id, register_id, nama, email, position, departement,
      tanggal_login::text, waktu_login::text, last_seen_at::text,
      coalesce(tanggal_logout, inferred_logout::date)::text AS tanggal_logout,
      coalesce(waktu_logout, inferred_logout::time)::text AS waktu_logout
    FROM login_history
    ORDER BY tanggal_login DESC, waktu_login DESC, id DESC
  `;
}

// Riwayat Log Activity & Log Login SMKI (b1_activity, b3_log_login). Khusus modul IT.
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const access = await checkModuleAccess(request, 'it');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });
  try {
    const history = await readNeon(async (tx) => {
      const profiles = await tx.$queryRaw`
        SELECT r.id, r.full_name, r.email, r.is_active, r.departement_id,
          CASE WHEN p.id IS NOT NULL THEN jsonb_build_object('title', p.title) END AS position,
          CASE WHEN d.id IS NOT NULL THEN jsonb_build_object('name', d.name) END AS department
        FROM public.b2_register r
        LEFT JOIN public.d3_positions p ON p.id = r.position_id
        LEFT JOIN public.d3_departments d ON d.id = r.departement_id
        ORDER BY r.id
      `;
      const activities = await tx.$queryRaw`
        SELECT id, register_id, user_id, description, host(ip_address) AS ip_address, user_agent, created_at
        FROM public.b1_activity
        ORDER BY created_at DESC, id DESC
      `;
      const logins = await readLogins(tx);
      return { profiles, activities, logins };
    }, { maxWait: 10_000, timeout: 60_000 }); // sama dengan SMKI asli: riwayat bisa besar.
    return historyResponse(request, history, headers);
  } catch (error) {
    console.error('[SMKI activity-history] gagal memuat riwayat:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Riwayat aktivitas belum bisa dimuat.' }, { status: 503, headers });
  }
}
