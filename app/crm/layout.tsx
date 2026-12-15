import { DashboardHeader } from "@/modules/crm/components/dashboard/DashboardHeader";
import { DashboardShell } from "@/modules/crm/components/dashboard/DashboardShell";
import { createServerSupabaseClient } from "@/modules/crm/lib/supabase/server";
import { getCurrentUserScope } from "@/modules/crm/lib/auth/roles";
import { isRegisterAccountActive } from "@/modules/crm/lib/auth/account-status";
import { canAccessPath, roleHome } from "@/modules/crm/lib/auth/route-access";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getModuleUser } from "@/lib/module-access";
import { LanguageProvider } from "@/modules/crm/lib/i18n/LanguageContext";
import "@/modules/crm/crm.css";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  // Web gabungan: CRM hanya untuk akun modul Commercial / Customer Success (lib/landing-modules.ts).
  let moduleUser: Awaited<ReturnType<typeof getModuleUser>> | undefined;
  try {
    moduleUser = await getModuleUser();
  } catch {
    moduleUser = undefined; // database sibuk: lanjut ke pemeriksaan CRM di bawah
  }
  if (moduleUser === null) redirect("/login");
  if (moduleUser && !moduleUser.modules.some((id) => id === "commercial" || id === "customer_success")) {
    redirect("/?akses=modul");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return (
      <main className="mx-auto max-w-3xl p-8" role="alert">
        Supabase configuration is missing. Set the public Supabase URL and key, then restart the application.
      </main>
    );
  }

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const scope = await getCurrentUserScope(supabase);
  if (!scope) redirect("/login");

  const isActive = await isRegisterAccountActive(user, supabase);
  if (!isActive) redirect("/login?inactive=1");

  const pathname = (await headers()).get("x-pathname");
  if (pathname && !canAccessPath(scope.role, pathname)) {
    redirect(roleHome(scope.role));
  }

  return (
    <LanguageProvider>
    <DashboardShell>
      <DashboardHeader
        isManager={Boolean(scope.isManager)}
        userRole={scope.role}
        initialUsername={scope.name}
        positionTitle={moduleUser?.positionTitle ?? null}
        positionCode={moduleUser?.positionCode ?? null}
      />
      {children}
    </DashboardShell>
    </LanguageProvider>
  );
}
