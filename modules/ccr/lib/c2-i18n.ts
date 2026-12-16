"use client";

import { useLanguage } from "@/modules/ccr/lib/i18n/LanguageContext";

export type Lang = "id" | "en";

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Bahasa halaman Cost & Tax mengikuti tombol EN/ID di header CCR (LanguageContext), bukan penyimpanan sendiri. */
export function useLang() {
  const { language, setLanguage } = useLanguage();
  return { lang: language as Lang, setLang: setLanguage as (next: Lang) => void, isEn: language === "en" };
}

/** Menampilkan label bulan dalam ID/EN tanpa mengubah nilai periode asli ke API. */
export function formatPeriodLabel(period: string, lang: Lang): string {
  if (!period) return "";
  const parts = period.trim().split(" ");
  if (parts.length !== 2) return period;
  const [month, year] = parts;
  const idIdx = MONTHS_ID.findIndex((m) => m.toLowerCase() === month.toLowerCase());
  const enIdx = MONTHS_EN.findIndex((m) => m.toLowerCase() === month.toLowerCase());
  const idx = idIdx >= 0 ? idIdx : enIdx;
  if (idx < 0) return period;
  return `${lang === "en" ? MONTHS_EN[idx] : MONTHS_ID[idx]} ${year}`;
}

export function formatTimestamp(value: string | null | undefined, lang: Lang): string {
  if (!value || !Number.isFinite(Date.parse(value))) {
    return lang === "en" ? "Not recorded" : "Belum tercatat";
  }
  const locale = lang === "en" ? "en-GB" : "id-ID";
  return `${new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value))} WIB`;
}