import { Suspense } from "react";
import { redirect } from "next/navigation";
import FieldAgentApp from "@/modules/crm/components/field-agent/FieldAgentApp";
import { DashboardSkeleton } from "@/modules/crm/components/ui/Skeleton";
import { createServerSupabaseClient } from "@/modules/crm/lib/supabase/server";
import { getCurrentUserScope } from "@/modules/crm/lib/auth/roles";
import { getCrmRosterEntry } from "@/modules/crm/lib/auth/crm-role-map";
import { isRegisterAccountActive } from "@/modules/crm/lib/auth/account-status";

export const dynamic = "force-dynamic";

export default async function FieldAgentPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/login");

  const scope = await getCurrentUserScope(supabase);
  if (!scope) redirect("/login");
  if (!(await isRegisterAccountActive(scope.user, supabase))) redirect("/login?inactive=1");
  if (scope.role !== "field_agent") redirect("/crm");

  const rosterName = getCrmRosterEntry(scope.email)?.name;

  return (
    <div className="w-full">
      <Suspense fallback={<DashboardSkeleton />}>
        <FieldAgentApp currentUser={{ id: scope.user.id, name: rosterName || scope.name }} />
      </Suspense>
    </div>
  );
}
