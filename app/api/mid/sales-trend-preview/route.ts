import { readNeon } from '@/modules/mid/lib/neon';
import type { MidDashboardSummary } from '@/app/mid/dashboard/fetch-mid-report';
import { checkModuleAccess } from '@/lib/module-access';

export const runtime = 'nodejs';

// Laporan MID (tren, outstanding, total, ringkasan dashboard). Akses: login HRMS + modul MID (lib/module-access.ts).
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const report = new URL(request.url).searchParams.get('report') ?? 'trend';
  if (!['trend', 'outstanding', 'totals', 'dashboard'].includes(report)) {
    return Response.json({ error: 'Laporan tidak ditemukan.' }, { status: 404, headers });
  }

  const access = await checkModuleAccess(request, 'mid');
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status, headers });

  try {
    if (report === 'outstanding') {
      const rows = await readNeon((tx) => tx.$queryRaw`
        SELECT outstanding_row_id, customer, job_number, outstanding_amount::double precision AS outstanding_amount,
               to_char(due_date, 'YYYY-MM-DD') AS due_date, overdue_by, status, source
        FROM public.b1_outstanding
        ORDER BY due_date ASC NULLS LAST, outstanding_row_id
      `);
      return Response.json({ data: rows }, { headers });
    }

    if (report === 'dashboard') {
      const [summary] = await readNeon((tx) => tx.$queryRaw<MidDashboardSummary[]>`
        SELECT
          (SELECT count(*)::int FROM public.b2_register) AS employees,
          (SELECT count(*)::int FROM public.d1_job_positions WHERE status_posisi::text ILIKE 'active') AS vacancies,
          (SELECT count(DISTINCT btrim(kpi_name))::int FROM public.d1_kpi_definitions WHERE btrim(kpi_name) <> '') AS kpis,
          (SELECT count(*)::int FROM public.a1_customers) AS customers,
          (SELECT count(*)::int FROM public.a3_tasks WHERE status::text ILIKE 'completed') AS "completedTasks",
          (SELECT coalesce(sum(total_profit), 0)::double precision FROM public.b1_linechart) AS profit,
          (SELECT coalesce(sum(outstanding_amount), 0)::double precision FROM public.b1_outstanding) AS outstanding,
          (SELECT count(*)::int FROM public.c1_overdue_alert WHERE alert_status::text ILIKE 'high risk') AS "highRisk"
      `);
      return Response.json({ data: summary }, { headers });
    }

    if (report === 'totals') {
      const [totals] = await readNeon((tx) => tx.$queryRaw<{ profit: number; outstanding: number }[]>`
        SELECT (SELECT coalesce(sum(total_profit), 0)::double precision FROM public.b1_linechart) AS profit,
               (SELECT coalesce(sum(outstanding_amount), 0)::double precision FROM public.b1_outstanding) AS outstanding
      `);
      return Response.json({ data: totals }, { headers });
    }

    const rows = await readNeon((tx) => tx.$queryRaw`
        SELECT to_char(period_month, 'YYYY-MM-DD') AS period_month,
               total_revenue::double precision AS total_revenue,
               total_profit::double precision AS total_profit
        FROM public.b1_linechart
        ORDER BY period_month
    `);
    return Response.json({ data: rows }, { headers });
  } catch (error) {
    console.error('[MID] laporan gagal dimuat:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Data laporan MID gagal dimuat.' }, { status: 502, headers });
  }
}
