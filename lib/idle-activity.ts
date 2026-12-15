"use client";

// Waktu aktivitas terakhir untuk logout idle di luar HRMS (components/ModuleIdleGuard.tsx).
// Disimpan di localStorage supaya berlaku lintas tab dan setelah browser ditutup.
// Wajib diperbarui saat login dan dihapus saat logout; kalau tidak, nilai lama membuat login baru langsung dianggap idle.

export const LAST_ACTIVITY_KEY = "andima-last-activity";

export function readLastActivity(): number | null {
  try {
    const value = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeLastActivity(time: number = Date.now()) {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(time));
  } catch {
    // Storage bisa dinonaktifkan browser; batas tetap dihitung di memori tab.
  }
}

export function clearLastActivity() {
  try {
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // Diabaikan.
  }
}
