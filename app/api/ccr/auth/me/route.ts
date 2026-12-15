export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Data akun CCR (peran FAT) untuk halaman C2. Sesi dari login HRMS (modules/ccr/lib/c2/server.ts).
export { me as GET } from "@/modules/ccr/lib/c2/server";
