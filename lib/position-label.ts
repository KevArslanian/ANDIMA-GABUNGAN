// Label jabatan yang sama di semua modul web gabungan (landing, MID, CRM, CCR).
// Direktur (kode jabatan DIR-*) cukup "Director" / "Direktur" sesuai bahasa aktif; jabatan lain memakai judul jabatan.

export function isDirectorCode(code: string | null | undefined) {
  return String(code ?? "").trim().toUpperCase().startsWith("DIR-");
}

export function positionLabel(
  code: string | null | undefined,
  title: string | null | undefined,
  language: string | null | undefined,
): string | null {
  if (isDirectorCode(code)) return String(language ?? "").toLowerCase() === "id" ? "Direktur" : "Director";
  return title?.trim() || null;
}
