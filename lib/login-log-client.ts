"use client";

// Pencatatan Log Login (b3_log_login, ditampilkan di SMKI) dari browser. Best-effort: kegagalan tidak boleh
// menghalangi login/logout. Server: app/api/login-log/*.
import { createClient } from "@/utils/supabase/client";

async function post(path: string, extraHeaders: Record<string, string> = {}) {
  try {
    const { data: { session } } = await createClient().auth.getSession();
    if (!session) return;
    await fetch(path, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}`, ...extraHeaders },
      cache: "no-store",
      keepalive: true,
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Diabaikan: Log Login hanya pencatatan.
  }
}

/** Dipanggil setelah login berhasil. */
export function recordLogin() {
  return post("/api/login-log");
}

/** Dipanggil sebelum sesi dihapus saat logout. */
export function recordLogout() {
  return post("/api/login-log/logout");
}

/** Tanda sesi masih aktif. resume = membuka lagi baris hari ini (masuk ulang ke aplikasi). */
export function recordHeartbeat(resume = false) {
  return post("/api/login-log/heartbeat", { "X-Resume-Login-Session": resume ? "true" : "false" });
}
