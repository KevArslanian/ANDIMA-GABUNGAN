import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/modules/ccr/components/appshell";
import { getModuleUser, type ModuleUser } from "@/lib/module-access";
import "@/modules/ccr/ccr.css";

// CCR di web gabungan: login HRMS + modul Finance, hanya manager FAT (kode -MGR) dan Director of Finance (DIR-FAT)
// (lib/landing-modules.ts, isCcrManagerPosition). Keduanya dianggap MANAGEMENT di CCR (authorization.ts).
// Hak di dalam CCR tetap aturan CCR asli: C1 (Sales Overview, Overdue, dokumen) untuk resolved_role MANAGEMENT,
// C2 (Tax & Cost) untuk jabatan FAT (modules/ccr/lib/c2/roles.ts).
export default async function CcrLayout({ children }: { children: ReactNode }) {
  let user: ModuleUser | null | undefined;
  try {
    user = await getModuleUser();
  } catch {
    // Database sibuk: halaman tetap dibuka; API /api/ccr/* tetap memeriksa akses sendiri.
    user = undefined;
  }
  if (user === null) redirect("/login");
  if (user && !user.modules.includes("finance")) redirect("/?akses=modul");

  return <AppShell>{children}</AppShell>;
}
