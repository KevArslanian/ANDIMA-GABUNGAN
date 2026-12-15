import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/modules/crm/lib/supabase/server";
import { getCurrentUserScope } from "@/modules/crm/lib/auth/roles";
import { roleHome } from "@/modules/crm/lib/auth/route-access";

export const dynamic = "force-dynamic";

export default async function DashboardRoute() {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const scope = await getCurrentUserScope(supabase);
    if (scope) {
      redirect(roleHome(scope.role));
    }
  }
  redirect("/crm/sales-executive");
}
