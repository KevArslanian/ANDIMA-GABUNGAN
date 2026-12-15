import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/modules/crm/lib/supabase/server";
import { checkModuleAccess } from "@/lib/module-access";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  // CRM asli membaca corp_jobs tanpa login; di web gabungan wajib akun modul CRM.
  const access = await checkModuleAccess(request, ["commercial", "customer_success"]);
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status });
  try {
    const supabase = createAdminSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database configuration is unavailable." }, { status: 500 });
    }
    const { data, error } = await supabase
      .from("corp_jobs")
      .select("*, customer:a1_customers(id, company_name)");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal Server Error" },
      { status: 500 }
    );
  }
}
