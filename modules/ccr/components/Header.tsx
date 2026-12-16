"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlarmClock, AlertTriangle, Wallet } from "lucide-react";
import HeaderAccount from "@/modules/ccr/components/headeraccount";
import { useAccount } from "@/modules/ccr/components/account-provider";
import { useLanguage } from "@/modules/ccr/lib/i18n/LanguageContext";
import { useSidebar } from "@/modules/ccr/components/sidebar-context";
import type { CcrNotification } from "@/modules/ccr/lib/notifications";
import { useCcrReadState } from "@/modules/ccr/lib/useCcrReadState";

const NOTIF_POLL_MS = 300_000;

const NOTIF_ICON = {
  overdue: { Icon: AlertTriangle, className: "bg-red-50 text-red-600" },
  promise_due: { Icon: AlarmClock, className: "bg-amber-50 text-amber-600" },
  promise_missed: { Icon: AlarmClock, className: "bg-amber-50 text-amber-600" },
  payment: { Icon: Wallet, className: "bg-emerald-50 text-emerald-600" },
} as const;

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
}

function formatNotifDate(date: string, language: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString(language === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Lonceng CCR: data dari /api/ccr/v1/notifications, dimuat ulang tiap 5 menit dan saat tab kembali aktif. */
function useCcrNotifications() {
  const [items, setItems] = useState<CcrNotification[]>([]);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let controller: AbortController | null = null;

    async function load() {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      try {
        const response = await fetch("/api/ccr/v1/notifications", { cache: "no-store", signal: current.signal });
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { data?: { items?: CcrNotification[] } };
        if (current.signal.aborted) return;
        setItems(Array.isArray(body?.data?.items) ? body.data.items : []);
        setHasError(false);
      } catch {
        if (!current.signal.aborted) setHasError(true);
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") void load();
    }

    void load();
    const timer = window.setInterval(load, NOTIF_POLL_MS);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return { items, hasError };
}

interface HeaderProps {
  pageName: string;
}

export const Header: React.FC<HeaderProps> = ({ pageName }) => {
  const { language, setLanguage, t } = useLanguage();
  const { toggleSidebar } = useSidebar();
  const { account } = useAccount();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const { items: notifications, hasError: notifError } = useCcrNotifications();
  const notificationIds = useMemo(() => notifications.map((item) => item.id), [notifications]);
  const { readIds, markRead, markAllRead } = useCcrReadState(account?.id ?? null, notificationIds);
  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length;

  function notificationTitle(item: CcrNotification) {
    const params = { invoice: item.invoiceNumber };
    switch (item.kind) {
      case "overdue":
        return t(`nav.notifOverdue${item.bucket ?? 1}`, params);
      case "promise_due":
        return t("nav.notifPromiseDue", params);
      case "promise_missed":
        return t("nav.notifPromiseMissed", params);
      default:
        return t("nav.notifPayment", params);
    }
  }

  function notificationDetail(item: CcrNotification) {
    const parts = [item.customerName];
    if (item.amount !== null) parts.push(formatRupiah(item.amount));
    if (item.kind === "overdue" && typeof item.daysOverdue === "number") {
      parts.push(t("nav.notifOverdueDays", { days: item.daysOverdue }));
    }
    return parts.filter(Boolean).join(" · ");
  }

  // Close notifications popover on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const translatedPageName = (() => {
    switch (pageName) {
      case "Sales Overview":
        return t("nav.salesOverview", pageName);
      case "Upload Documents":
      case "Uploaded Documents":
        return t("nav.uploadedDocuments", pageName);
      case "Customer Analytics":
        return t("nav.customerAnalytics", pageName);
      case "Overdue Alert":
        return t("nav.overdueAlert", pageName);
      default:
        return pageName;
    }
  })();

  return (
    <header className="h-[58px] bg-[#FFFFFF] border-b border-[#E2E8F0] flex items-center justify-between shrink-0 sticky top-0 z-20">
      {/* Left Group: Burger Toggle + Brand Title & Breadcrumb */}
      <div className="flex items-center h-full min-w-0">
        {/* Burger Button Compartment */}
        <div className="h-full px-2.5 sm:px-3.5 flex items-center justify-center border-r border-[#F1F5F9] shrink-0">
          <button
            id="burgerBtn"
            type="button"
            onClick={toggleSidebar}
            aria-label="Toggle Sidebar"
            className="w-[28px] h-[28px] rounded-[6px] bg-[#3B6FF5] hover:bg-[#2E61E6] active:bg-[#2554D1] flex flex-col items-center justify-center gap-[3.5px] transition-colors cursor-pointer shadow-2xs"
          >
            {/* Three Crisp White (#FFFFFF) Horizontal Bars */}
            <span className="w-[14px] h-[1.75px] bg-[#FFFFFF] rounded-full block" />
            <span className="w-[14px] h-[1.75px] bg-[#FFFFFF] rounded-full block" />
            <span className="w-[14px] h-[1.75px] bg-[#FFFFFF] rounded-full block" />
          </button>
        </div>

        {/* Navbar Title ("Andima CCR" in #121B2E) & Breadcrumb in #3F4940 */}
        <div className="pl-3 sm:pl-4 pr-2 sm:pr-3 flex items-center gap-2 sm:gap-3.5 truncate">
          <span className="text-[#121B2E] font-bold text-[14px] tracking-[-0.01em] whitespace-nowrap">
            Andima CCR
          </span>
          <span
            id="breadcrumbLabel"
            className="hidden md:inline text-[#3F4940] font-medium text-[11.5px] tracking-[-0.005em] truncate"
          >
            CCR / <strong className="text-[#1D4ED8] font-bold">{translatedPageName}</strong>
          </span>
        </div>
      </div>

      {/* Right Group: Language Switcher + Notification Bell + User Profile */}
      <div className="flex items-center h-full shrink-0">
        {/* Language Switcher Compartment */}
        <div className="h-full px-2 sm:px-3 flex items-center justify-center border-l border-[#E2E8F0]">
          <div
            role="group"
            aria-label={t("nav.selectLanguage", "Select language")}
            className="inline-flex shrink-0 items-center rounded-full border border-[#e2e8f0] bg-[#f1f5f9] p-[3px] text-[12px] font-medium"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`rounded-full px-2.5 py-0.5 text-[12px] transition-all cursor-pointer ${
                language === "en"
                  ? "bg-white text-[#121B2E] shadow-2xs font-bold"
                  : "text-[#424753] hover:text-[#121B2E]"
              }`}
              aria-label={t("nav.switchToEnglish", "Switch language to English")}
              aria-pressed={language === "en"}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("id")}
              className={`rounded-full px-2.5 py-0.5 text-[12px] transition-all cursor-pointer ${
                language === "id"
                  ? "bg-white text-[#121B2E] shadow-2xs font-bold"
                  : "text-[#424753] hover:text-[#121B2E]"
              }`}
              aria-label={t("nav.switchToIndonesian", "Switch language to Indonesian")}
              aria-pressed={language === "id"}
            >
              ID
            </button>
          </div>
        </div>

        {/* Notification Bell Compartment */}
        <div
          ref={notifRef}
          className="h-full px-2.5 sm:px-4 flex items-center justify-center border-l border-[#E2E8F0] relative"
        >
          <button
            id="notifBtn"
            type="button"
            onClick={() => setIsNotifOpen((prev) => !prev)}
            aria-label={t("nav.notifications", "Notifications")}
            aria-expanded={isNotifOpen}
            className="relative p-1.5 rounded-lg hover:bg-slate-100 text-[#334155] transition-colors cursor-pointer"
          >
            {/* Outline Bell SVG */}
            <svg
              className="w-[18px] h-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {/* Circular Red Notification Badge */}
            {unreadCount > 0 && (
              <span
                id="notifBadge"
                className="absolute -top-0.5 -right-1 min-w-[16px] h-[16px] px-[3px] rounded-full bg-[#DC2626] text-[#FFFFFF] text-[9.5px] font-bold flex items-center justify-center leading-none shadow-2xs"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Clean Notification Popover Dropdown */}
          {isNotifOpen && (
            <div
              id="notifDropdown"
              className="fixed inset-x-3 top-[62px] sm:absolute sm:inset-x-auto sm:right-3 sm:top-[54px] sm:w-80 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-1"
            >
              <div className="px-3.5 py-2 border-b border-[#F1F5F9] flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#121B2E]">
                  {t("nav.notifications", "Notifications")}
                </span>
                {unreadCount > 0 && (
                  <button
                    id="markReadBtn"
                    type="button"
                    onClick={markAllRead}
                    className="text-[12px] font-semibold text-[#3B6FF5] hover:underline cursor-pointer"
                  >
                    {t("nav.markAllRead", "Mark all read")}
                  </button>
                )}
              </div>
              <div className="max-h-[min(24rem,calc(100vh-7rem))] overflow-y-auto divide-y divide-[#F1F5F9] text-[12px]">
                {notifications.length === 0 ? (
                  <p className="px-3.5 py-4 text-center text-[#64748B]">
                    {notifError ? t("nav.notifError", "Notifications could not be loaded.") : t("nav.notifEmpty", "No notifications yet.")}
                  </p>
                ) : (
                  notifications.map((item) => {
                    const isUnread = !readIds.includes(item.id);
                    const { Icon, className: iconClass } = NOTIF_ICON[item.kind];
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => {
                          markRead(item.id);
                          setIsNotifOpen(false);
                        }}
                        className={`flex gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-slate-50 ${isUnread ? "bg-[#F5F8FF]" : ""}`}
                      >
                        <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${iconClass}`}>
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block break-words text-[#121B2E] ${isUnread ? "font-bold" : "font-semibold"}`}>
                            {notificationTitle(item)}
                          </span>
                          <span className="mt-0.5 block break-words text-[12px] text-[#64748B]">{notificationDetail(item)}</span>
                          <span className="mt-0.5 block text-[11px] text-[#94A3B8]">{formatNotifDate(item.date, language)}</span>
                        </span>
                        {isUnread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#3B6FF5]" aria-hidden="true" />}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Compartment */}
        <HeaderAccount />
      </div>
    </header>
  );
};

export default Header;
