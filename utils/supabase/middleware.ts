import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { DB_API_BASE, AUTH_COOKIE, DB_PUBLIC_KEY } from "@/lib/db/config";
import { getPrisma } from "@/lib/db/prisma";
import { dbServerFetch } from "@/lib/db/server-fetch";
import { isHrOrManager, isHrmsApi, isStaffOnlyApi, isStaffOnlyPage } from "@/lib/access-rules";
import { getLandingModules, hasHrmsModuleFromIds } from "@/lib/landing-modules";

// Rute internal yang wajib login (gabungan D1 + D2 + D3).
// Rute publik D2 (/jobs, /registration-form) sengaja tidak dimasukkan.
/** Penanda: query role ke database gagal (berbeda dengan akun tidak ditemukan). */
const ROLE_LOOKUP_FAILED = Symbol("role-lookup-failed");

const protectedPathPrefixes = [
  // D1 - Manajemen Posisi & Kompetensi
  "/manajemen-posisi-dan-kompetensi",
  // D2 - Recruitment Pipeline
  "/kanban",
  "/fit-proper",
  "/job-openings",
  "/recruitment/job-openings",
  "/squad-d2/src/app/kanban",
  "/squad-d2/src/app/fit-proper",
  "/squad-d2/src/app/job-openings",
  // D4 - Performance & Training
  "/dashboard",
  "/performance",
  "/kpi",
  "/daily-kpi",
  "/competency",
  "/development",
  "/training",
  "/profile",
  // Modul angkatan (login HRMS yang sama; akses modul dicek di layout & API masing-masing)
  "/mid",
  "/crm",
  "/ccr",
  // D3 - Employee Management
  "/employees",
  "/employee-profile",
  "/biometric-enrollment",
  "/face-biometric-attendance",
  "/attendance",
  "/attendance-productivity",
  "/employee-report-ticket",
  "/feedback-reward",
];

/** Halaman modul lain (bukan HRMS) yang tetap wajib login; aksesnya dicek di layout modul masing-masing. */
const NON_HRMS_PREFIXES = ["/mid", "/crm", "/ccr"];

/** Halaman HRMS (D1–D4): wajib login + modul HRMS (departemen HCC). */
function isHrmsPage(pathname: string) {
  if (pathname === "/") return false;
  if (NON_HRMS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return false;
  return isProtectedPath(pathname);
}

function isProtectedPath(pathname: string) {
  // "/" = landing page setelah login (dicek persis, bukan sebagai prefix).
  if (pathname === "/") return true;
  return protectedPathPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

// extraRequestHeaders: header tambahan untuk render halaman (mis. nonce CSP D1 dari proxy.ts).
export async function updateSession(request: NextRequest, extraRequestHeaders: Record<string, string> = {}) {
  const forwardHeaders = () => {
    const headers = new Headers(request.headers);
    for (const [key, value] of Object.entries(extraRequestHeaders)) headers.set(key, value);
    return headers;
  };

  let supabaseResponse = NextResponse.next({
    request: {
      headers: forwardHeaders(),
    },
  });

  // Sesi login & query dijalankan langsung ke database (lib/db), bukan ke Supabase.
  const supabase = createServerClient(
    DB_API_BASE,
    DB_PUBLIC_KEY,
    {
      cookieOptions: { name: AUTH_COOKIE },
      global: { fetch: dbServerFetch },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            void options;
            request.cookies.set(name, value);
          })
          supabaseResponse = NextResponse.next({
            request: { headers: forwardHeaders() },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    },
  );

  // getUser validates the access token and refreshes the response cookies when
  // needed. Do not use getSession here because it does not validate the token.
  const { data: { user } } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  const redirectToLogin = (reason?: string) => {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = reason ? `?reason=${reason}` : "";
    const response = NextResponse.redirect(loginUrl);

    // Keep cookies refreshed or cleared by the SSR Supabase adapter when the
    // redirect response replaces the in-progress response.
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  };

  const protectedPath = isProtectedPath(pathname);
  const staffOnlyApi = isStaffOnlyApi(pathname);
  const staffOnlyPage = isStaffOnlyPage(pathname);
  const hrmsPage = isHrmsPage(pathname);
  const hrmsApi = isHrmsApi(pathname);
  // API modul CRM (/api/crm/*): wajib login + modul Commercial / Customer Success.
  const crmApi = pathname === "/api/crm" || pathname.startsWith("/api/crm/");
  // API modul CCR (/api/ccr/*): wajib login + modul Finance.
  const ccrApi = pathname === "/api/ccr" || pathname.startsWith("/api/ccr/");

  if (protectedPath && !user) {
    return redirectToLogin();
  }

  if ((staffOnlyApi || staffOnlyPage || hrmsApi || crmApi || ccrApi) && !user) {
    if (staffOnlyApi || hrmsApi || crmApi || ccrApi) return NextResponse.json({ success: false, message: "Login diperlukan." }, { status: 401 });
    return redirectToLogin();
  }

  const redirectToLanding = (akses: "ditolak" | "modul") => {
    const landingUrl = request.nextUrl.clone();
    landingUrl.pathname = "/";
    landingUrl.search = `?akses=${akses}`;
    const response = NextResponse.redirect(landingUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  };

  // Jalankan cek idle session dan cek akun (role + modul) secara paralel (Prisma langsung tanpa PostgREST/loadSchema)
  // untuk memangkas round-trip serial sebelum halaman mulai dirender (LCP).
  if (user && (protectedPath || staffOnlyApi || staffOnlyPage || hrmsApi || crmApi || ccrApi)) {
    const needsAccount = staffOnlyApi || staffOnlyPage || hrmsPage || hrmsApi || crmApi || ccrApi || pathname === "/";
    const [idleResult, account] = await Promise.all([
      // Sesi idle & lokasi kerja (aturan D3) hanya untuk halaman HRMS: hanya halaman HRMS yang memperbarui
      // timer idle (SessionIdleGuard), dan akun modul lain tidak wajib punya lokasi kerja HRMS.
      hrmsPage ? supabase.rpc("d3_get_idle_session_status") : Promise.resolve(null),
      needsAccount
        ? getPrisma().b2_register.findFirst({
            where: { auth_user_id: user.id, is_active: true },
            select: { app_role: true, d3_positions: { select: { code: true } }, d3_departments: { select: { code: true } } },
          }).catch((error: unknown) => {
            console.error("[proxy] gagal membaca akun dari b2_register:", error instanceof Error ? error.message : error);
            return ROLE_LOOKUP_FAILED;
          })
        : Promise.resolve(null),
    ]);
    // Database sedang tidak bisa dihubungi (mis. slot koneksi penuh): pakai data yang tercatat di token login
    // (ditandatangani AUTH_SECRET dari b2_register saat login), bukan langsung menolak akun.
    const lookupFailed = typeof account === "symbol";
    const appRole = lookupFailed
      ? ((user.app_metadata?.app_role ?? user.user_metadata?.role) as string | undefined)
      : (account?.app_role as string | undefined);
    const modules = lookupFailed
      ? null
      : getLandingModules({
          positionCode: account?.d3_positions?.code ?? null,
          departmentCode: account?.d3_departments?.code ?? null,
        });
    const hasHrms = modules
      ? modules.includes("hr")
      : hasHrmsModuleFromIds(user.user_metadata?.position_id, user.user_metadata?.departement_id);
    // Database sibuk: API CRM tetap memeriksa login sendiri, jadi tidak ditolak di sini.
    const hasCrm = modules ? modules.includes("commercial") || modules.includes("customer_success") : true;
    const hasFinance = modules ? modules.includes("finance") : true;

    if (idleResult) {
      const idleSession = Array.isArray(idleResult.data) ? idleResult.data[0] as { status?: string } | undefined : undefined;

      // Do not evict a valid user during a transient API failure. A concrete
      // non-ACTIVE status is enforced server-side on every protected route.
      if (!idleResult.error && idleSession?.status && idleSession.status !== "ACTIVE") {
        await supabase.auth.signOut({ scope: "local" });
        const reason = idleSession.status === "LOCATION_UNMAPPED"
          ? "location"
          : idleSession.status === "PROFILE_UNAVAILABLE"
            ? "profile"
            : "idle";
        return redirectToLogin(reason);
      }
    }

    // Landing: akun tanpa modul di web gabungan (mis. akun IT, SMKI dipisah) dikeluarkan dengan pesan "tidak memiliki akses".
    if (pathname === "/" && modules && modules.length === 0) {
      await supabase.auth.signOut({ scope: "local" });
      return redirectToLogin("akses");
    }

    if (ccrApi && !hasFinance) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "Fitur CCR hanya untuk akun Finance." } }, { status: 403 });
    }

    if (crmApi && !hasCrm) {
      return NextResponse.json({ success: false, error: "Fitur CRM hanya untuk akun Commercial / Customer Success." }, { status: 403 });
    }

    // Modul HRMS (D1–D4) hanya untuk departemen Human Capital & Culture (lib/landing-modules.ts).
    if ((hrmsPage || hrmsApi) && !hasHrms) {
      if (hrmsApi) return NextResponse.json({ success: false, message: "Fitur HRMS hanya untuk departemen Human Capital & Culture." }, { status: 403 });
      return redirectToLanding("modul");
    }

    // Aturan role (lib/access-rules.ts): D1, D2, dan Presensi & Produktivitas D3 hanya untuk HR & Manager.
    if ((staffOnlyApi || staffOnlyPage) && !isHrOrManager(appRole)) {
      if (staffOnlyApi) return NextResponse.json({ success: false, message: "Fitur ini hanya untuk HR atau Manager." }, { status: 403 });
      return redirectToLanding("ditolak");
    }
  }

  if (user && (pathname === "/login" || pathname === "/register")) {
    const appUrl = request.nextUrl.clone();
    appUrl.pathname = "/"; // sudah login -> landing page
    appUrl.search = "";
    return NextResponse.redirect(appUrl);
  }

  return supabaseResponse;
}
