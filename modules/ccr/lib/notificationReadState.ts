// Status "sudah dibaca" notifikasi CCR disimpan per akun di localStorage browser.
// Modul murni (tanpa React) supaya bisa diuji dengan `npm run test:ccr`. Hook React ada di useCcrReadState.ts.

export const READ_KEY_PREFIX = "ccr-notif-read:";

/** Isi localStorage → daftar ID. Kosong, JSON rusak, atau bukan array → []. */
export function parseReadIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

/** Buang ID yang sudah tidak tampil, supaya localStorage tidak terus membesar. */
export function pruneReadIds(readIds: string[], currentIds: string[]): string[] {
  const current = new Set(currentIds);
  return readIds.filter((id) => current.has(id));
}
