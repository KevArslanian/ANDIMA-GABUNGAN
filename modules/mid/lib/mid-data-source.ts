// Web gabungan: semua laporan & log MID dibaca dari database bersama (Aiven) lewat API server,
// sama dengan mode NEXT_PUBLIC_NEON_*=1 di repo MID asli.
export const useNeonMidReads = true;
export const useNeonActivityReads = true;
export const useNeonActivityEvents = true;
export const useNeonLoginHistory = true;
export const useNeonActivityHybrid = false;
