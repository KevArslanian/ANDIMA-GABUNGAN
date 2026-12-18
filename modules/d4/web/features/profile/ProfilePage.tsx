"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createD4BrowserClient } from "../../../supabase/client";
import { useD4, useSnapshot } from "../../data/D4DataProvider";
import { departmentOf, employeeById, positionOf } from "../../data/selectors";
import { useLanguage } from "../../i18n/LanguageProvider";
import { roleLabel } from "../../ui/AppShell";

/**
 * Every account has a profile and changes its own password here (mas Bram via Gebi, 25 Nov 2026). Personal data stays
 * read-only: HR keeps it in the employee master. Resetting someone else's password to a default is IT's, outside D4.
 */
export function ProfilePage() {
  const snapshot = useSnapshot();
  const { mode } = useD4();
  const { t } = useLanguage();
  const me = employeeById(snapshot, snapshot.actorEmployeeId);
  // The employee master has no email; the live account does. The preview has no account behind it.
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    if (mode !== "live") return;
    let active = true;
    createD4BrowserClient().auth.getUser().then(({ data }) => { if (active) setEmail(data.user?.email ?? ""); }).catch(() => { if (active) setEmail(""); });
    return () => { active = false; };
  }, [mode]);
  const name = me?.fullName?.trim() || email || "-";
  const fields = [
    [t("Name"), name, "profile-name"],
    [t("Department"), departmentOf(snapshot, me)?.name, "info-department"],
    [t("Position"), positionOf(snapshot, me)?.title, "info-position"],
    [t("Account"), mode === "live" ? email ?? "…" : t("Tidak tersedia di pratinjau"), "info-email"],
    [t("Employee ID"), me?.employeeId, "info-employee-id"],
  ];

  return <div>
    <div className="mb-4 px-2 sm:px-3">
      <h1 data-testid="page-title" className="text-2xl font-bold text-black sm:text-[28px]">{t("User profile")}</h1>
      <p className="mt-1 text-sm text-slate-600">{t("You can only change your password here.")}</p>
    </div>
    <section data-testid="card-profile" className="grid grid-cols-1 rounded-xl bg-white p-5 shadow-sm sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:p-6">
      <dl className="space-y-4 border-b border-slate-300 py-6 sm:row-span-2 sm:border-r sm:border-b-0 sm:py-0 sm:pr-8 lg:pr-12">
        {fields.map(([label, value, testId]) => <div key={testId}>
          <dt className="mb-1.5 text-lg font-semibold text-black">{label}</dt>
          <dd data-testid={testId} className="flex min-h-[43px] items-center rounded-lg bg-[#edf4f8] px-3 py-2 text-sm text-gray-600 [overflow-wrap:anywhere]">{value || "-"}</dd>
        </div>)}
      </dl>
      <div className="row-start-1 mx-2 flex flex-col items-center border-b border-slate-400 pb-5 sm:col-start-2 sm:mx-6 sm:pt-2 lg:mx-10">
        <div aria-hidden="true" className="grid size-28 place-items-center rounded-full border border-emerald-800/20 bg-[#d2e9df] text-6xl font-semibold text-emerald-800">{name.charAt(0).toUpperCase()}</div>
        <p className="mt-2 text-sm font-medium text-slate-600">
          <span className="sr-only">{t("Role")}: </span><span data-testid="profile-role">{t(roleLabel[snapshot.role] ?? "-")}</span>
        </p>
      </div>
      <div className="mx-2 pt-4 sm:mx-6 sm:pt-6 lg:mx-10">
        <p className="mb-1.5 text-lg font-semibold text-black">{t("Password")}</p>
        <div aria-hidden="true" className="flex h-[43px] items-center rounded-lg bg-[#edf4f8] px-3 text-sm text-gray-500">••••••••••••••</div>
        <Link href="/profile/update-password" className="inline-flex min-h-10 items-center rounded px-2 font-[family-name:var(--font-poppins)] text-xs font-semibold text-slate-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-700">{t("Change Password?")}</Link>
      </div>
    </section>
  </div>;
}
