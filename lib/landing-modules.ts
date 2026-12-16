// Modul (card) yang tampil di landing page. Dasarnya aturan landing page Andima-MID
// (branch feature/B2-login, app/landing-page/page.tsx): card yang tidak boleh diakses tidak ditampilkan.
// Penyesuaian web gabungan: card Human Resources (HRMS) hanya untuk departemen HCC (Human Capital & Culture);
// departemen lain hanya melihat modulnya sendiri. Card Finance (CCR) hanya untuk manager FAT (kode -MGR)
// dan Director of Finance (DIR-FAT), lihat isCcrManagerPosition.
// MID memakai UUID jabatan/departemen; di sini dipakai kode dari d3_positions / d3_departments
// (UUID Sales Executive di MID tidak ada di database, kodenya COM-SLS).

export type LandingModuleId = "mid" | "commercial" | "customer_success" | "hr" | "finance";

export const LANDING_MODULE_ORDER: LandingModuleId[] = ["mid", "commercial", "customer_success", "hr", "finance"];

export type LandingAccessInput = {
  /** d3_positions.code akun (mis. DIR-GEN, HCC-HR-MGR, COM-SLS). */
  positionCode: string | null;
  /** d3_departments.code akun (mis. HCC, IT, FAT, COM). */
  departmentCode: string | null;
};

const upper = (value: string | null) => (value ?? "").trim().toUpperCase();

/** Kode jabatan Director of Finance, Accounting & Digital Transformation. */
const DIRECTOR_OF_FINANCE_CODE = "DIR-FAT";

/**
 * Akun yang boleh membuka modul Finance (CCR): manager departemen FAT (kode berakhiran -MGR)
 * dan Director of Finance (DIR-FAT). Staf FAT dan Direktur lain tidak boleh.
 */
export function isCcrManagerPosition(positionCode: string | null, departmentCode: string | null): boolean {
  const position = upper(positionCode);
  if (position === DIRECTOR_OF_FINANCE_CODE) return true;
  return upper(departmentCode) === "FAT" && position.endsWith("-MGR");
}

export function getLandingModules({ positionCode, departmentCode }: LandingAccessInput): LandingModuleId[] {
  const position = upper(positionCode);
  const department = upper(departmentCode);
  const only = (...ids: LandingModuleId[]) => LANDING_MODULE_ORDER.filter((id) => ids.includes(id));

  // 1. Direktur: MID + Commercial + Customer Success; tanpa IT dan Human Resources.
  //    Finance (CCR) hanya untuk Director of Finance (DIR-FAT).
  if (position.startsWith("DIR-")) {
    return isCcrManagerPosition(positionCode, departmentCode)
      ? only("mid", "commercial", "customer_success", "finance")
      : only("mid", "commercial", "customer_success");
  }
  // 2. IT: SMKI dipisah menjadi aplikasi sendiri, jadi akun IT tidak punya modul di web ini (login ditolak).
  if (department === "IT" || position === "IT" || position.startsWith("IT-")) return [];
  // 3. Sales Executive & Manager of Customer Success: Commercial & Customer Success.
  if (position === "COM-SLS" || position === "COM-CS-MGR") return only("commercial", "customer_success");
  // 4. Field Agent: Commercial (CRM) saja, tanpa Customer Success.
  if (position === "COM-FA") return only("commercial");
  // 5. Lainnya per departemen: HCC -> Human Resources, FAT -> Finance (hanya manager -MGR; staf FAT tanpa modul),
  //    COM -> Commercial & Customer Success.
  if (department === "HCC") return only("hr");
  if (department === "FAT") return isCcrManagerPosition(positionCode, departmentCode) ? only("finance") : [];
  if (department === "COM") return only("commercial", "customer_success");
  return [];
}

// Cadangan saat database tidak bisa dibaca (mis. slot koneksi penuh): hitung dari UUID di token login.
const HCC_DEPARTMENT_ID = "6e116b24-22fe-4b8f-be7e-2159b99022bd";
const DIRECTOR_POSITION_IDS = new Set(["4acac2d4-8441-4cd8-bcd3-cf3ce4ca0ee0", "69530b28-b35f-4559-afe5-72c0dde0110d"]);

/** true bila token (user_metadata) menunjukkan akun departemen HCC non-direktur, yaitu akun modul HRMS. */
export function hasHrmsModuleFromIds(positionId: unknown, departmentId: unknown) {
  return departmentId === HCC_DEPARTMENT_ID && !(typeof positionId === "string" && DIRECTOR_POSITION_IDS.has(positionId));
}
