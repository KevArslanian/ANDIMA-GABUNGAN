"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { recordLogout } from "@/lib/login-log-client";
import { buttonClass, modalClass } from "@/components/ui/styles";

// Logout otomatis karena idle untuk halaman di luar HRMS (landing, MID, SMKI, CRM, CCR).
// HRMS memakai SessionIdleGuard (sesi idle D3 di server, butuh lokasi kerja). Modul lain tidak punya sesi D3,
// jadi batasnya dihitung di browser dengan aturan yang sama: 30 menit tanpa aktivitas, peringatan 60 detik.
// Waktu aktivitas terakhir disimpan di localStorage supaya berlaku lintas tab dan setelah browser ditutup.

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const WARNING_MS = 60 * 1000;
const ACTIVITY_THROTTLE_MS = 15_000;
const LAST_ACTIVITY_KEY = "andima-last-activity";
const activityEvents = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

const idleOverlayClass = modalClass.overlay.replace("z-50", "z-[100]");

function readLastActivity(): number | null {
  try {
    const value = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeLastActivity(time: number) {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(time));
  } catch {
    // Storage bisa dinonaktifkan browser; batas tetap dihitung di memori tab ini.
  }
}

export default function ModuleIdleGuard() {
  const router = useRouter();
  const [hasSession, setHasSession] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const lastActivity = useRef(0);
  const lastWrite = useRef(0);
  const isSigningOut = useRef(false);

  const signOut = useCallback(async (reason: "idle" | "manual") => {
    if (isSigningOut.current) return;
    isSigningOut.current = true;
    try {
      await recordLogout();
      await createClient().auth.signOut({ scope: "local" });
    } finally {
      router.replace(`/login?reason=${reason}`);
      router.refresh();
    }
  }, [router]);

  const markActive = useCallback((force = false) => {
    const now = Date.now();
    lastActivity.current = now;
    if (force || now - lastWrite.current >= ACTIVITY_THROTTLE_MS) {
      lastWrite.current = now;
      writeLastActivity(now);
    }
  }, []);

  // Hanya berjalan bila ada sesi login. Sesi yang ditinggal > 30 menit (mis. browser ditutup) langsung diakhiri.
  useEffect(() => {
    let active = true;
    void createClient().auth.getSession().then(({ data }) => {
      if (!active || !data.session) return;
      const stored = readLastActivity();
      if (stored !== null && Date.now() - stored >= IDLE_TIMEOUT_MS) {
        void signOut("idle");
        return;
      }
      markActive(true);
      setHasSession(true);
    });
    return () => { active = false; };
  }, [markActive, signOut]);

  useEffect(() => {
    if (!hasSession) return;

    const onActivity = (event: Event) => {
      if (!event.isTrusted) return;
      if (event.target instanceof Element && event.target.closest("[data-module-idle-dialog]")) return;
      markActive();
    };
    // Aktivitas di tab lain ikut memperpanjang sesi tab ini.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LAST_ACTIVITY_KEY || !event.newValue) return;
      const value = Number(event.newValue);
      if (Number.isFinite(value) && value > lastActivity.current) lastActivity.current = value;
    };

    activityEvents.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
    window.addEventListener("storage", onStorage);

    const timer = window.setInterval(() => {
      const latest = Math.max(lastActivity.current, readLastActivity() ?? 0);
      lastActivity.current = latest;
      const remaining = IDLE_TIMEOUT_MS - (Date.now() - latest);
      if (remaining <= 0) {
        void signOut("idle");
        return;
      }
      setRemainingSeconds(remaining <= WARNING_MS ? Math.ceil(remaining / 1000) : null);
    }, 1000);

    return () => {
      activityEvents.forEach((name) => window.removeEventListener(name, onActivity));
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, [hasSession, markActive, signOut]);

  if (!hasSession || remainingSeconds === null) return null;

  return (
    <div data-module-idle-dialog className={idleOverlayClass} role="dialog" aria-modal="true" aria-labelledby="module-idle-title">
      <section className={`${modalClass.panel} max-w-md p-6`}>
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-amber-700">Peringatan sesi</p>
        <h2 id="module-idle-title" className={`mt-2 ${modalClass.title}`}>Sesi Anda akan berakhir</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Tidak ada aktivitas terdeteksi. Anda akan logout otomatis dalam <strong>{remainingSeconds} detik</strong>.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => void signOut("manual")} className={buttonClass("secondary")}>
            Logout sekarang
          </button>
          <button
            type="button"
            onClick={() => { markActive(true); setRemainingSeconds(null); }}
            className={buttonClass("primary")}
          >
            Lanjutkan sesi
          </button>
        </div>
      </section>
    </div>
  );
}
