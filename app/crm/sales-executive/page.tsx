import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/modules/crm/lib/supabase/server";
import { getCurrentUserScope } from "@/modules/crm/lib/auth/roles";
import { SalesExecutiveDashboard } from "@/modules/crm/components/dashboard/SalesExecutiveDashboard";
import { getCustomers } from "@/modules/crm/lib/services/customer-service";
import { getSalesExecutiveMetrics } from "@/modules/crm/lib/services/sales-executive-metrics";

export const dynamic = "force-dynamic";

export default async function SalesExecutiveDashboardPage() {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const scope = await getCurrentUserScope(supabase);
    if (scope?.isManager) {
      redirect("/crm/manager-customer-success");
    }
  }
  let customers: Awaited<ReturnType<typeof getCustomers>>["customers"] = [];
  let customerCount: number | null = null;
  let initialDataError: string | undefined;

  const [customerResult, metrics] = await Promise.all([
    getCustomers({ perPage: 100 }).catch((error) => {
      initialDataError = error instanceof Error ? error.message : "Unable to load customer data from Supabase.";
      return { customers: [], total: 0 };
    }),
    getSalesExecutiveMetrics(),
  ]);

  customers = customerResult.customers || [];
  customerCount = customerResult.total ?? null;

  if (customerCount !== null) metrics.totalCustomers = customerCount;
  return <SalesExecutiveDashboard initialCustomers={customers} metrics={metrics} initialDataError={initialDataError} />;
}
