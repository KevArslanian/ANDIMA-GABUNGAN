"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { readJsonResponse } from "@/modules/ccr/lib/clientHttp";
import { positionLabel } from "@/lib/position-label";
export type Account = { id?: string; full_name: string; app_role: string | null; initials: string; position?: string | null; position_code?: string | null; department?: string | null };
const Context = createContext<{ account: Account | null; clearAccount: () => void }>({ account: null, clearAccount: () => {} });
export function AccountProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isPublic = pathname === "/login" || pathname === "/register" || pathname === "/auth" || pathname.startsWith("/auth/");
  const [account, setAccount] = useState<Account | null>(null);
  useEffect(() => {
    if (isPublic) return;
    const controller = new AbortController();
    fetch("/api/ccr/v1/account/me", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) { setAccount(null); return; }
      const body = await readJsonResponse<{ data?: Account }>(response);
      if (!controller.signal.aborted) setAccount(body?.data ?? null);
    }).catch(() => {});
    return () => controller.abort();
  }, [isPublic]);
  return <Context.Provider value={{ account: isPublic ? null : account, clearAccount: () => setAccount(null) }}>{children}</Context.Provider>;
}
export const useAccount = () => useContext(Context);
export function accountRole(role: string | null | undefined, fallback: string) {
  const normalized = typeof role === "string" ? role.trim().toUpperCase() : "";
  if (normalized === "MANAGEMENT" || normalized === "MANAGER") {
    return "Manager";
  }
  if (normalized === "STAFF") {
    return "Staff";
  }
  return fallback;
}

/** Label akun di header/sidebar CCR: judul jabatan (sama di semua modul web gabungan), cadangan: role CCR. */
export function accountLabel(
  account: { position?: string | null; position_code?: string | null; app_role: string | null } | null | undefined,
  fallback: string,
  language?: string,
) {
  return positionLabel(account?.position_code, account?.position, language) || accountRole(account?.app_role, fallback);
}
