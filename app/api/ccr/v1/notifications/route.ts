import { NextResponse } from "next/server";
import { buildCcrNotifications } from "@/modules/ccr/lib/notifications";
import { loadNotificationSources } from "@/modules/ccr/lib/server/notificationSources";
import { requireSession } from "@/modules/ccr/lib/server/http";
import { canUseCcr, getCcrProfile } from "@/modules/ccr/lib/server/authorization";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE });
}

// Notifikasi lonceng CCR: faktur overdue/naik bucket, Promise to Pay jatuh tempo/terlewat, pembayaran 7 hari terakhir.
export async function GET() {
  const session = await requireSession();
  if (session.error) return session.error;

  let profile;
  try {
    profile = await getCcrProfile(session.client, session.user!.id, { includeOrgDetails: false });
  } catch (error) {
    console.error("[ccr-notifications] gagal membaca profil:", error instanceof Error ? error.message : error);
    return errorResponse("AUTHORIZATION_UNAVAILABLE", "CCR authorization is unavailable.", 503);
  }
  if (!canUseCcr(profile)) return errorResponse("FORBIDDEN", "CCR access is required.", 403);

  try {
    const now = new Date();
    const items = buildCcrNotifications(await loadNotificationSources(now), now.toISOString().slice(0, 10));
    return NextResponse.json({ data: { items } }, { headers: NO_STORE });
  } catch (error) {
    console.error("[ccr-notifications] gagal memuat notifikasi:", error instanceof Error ? error.message : error);
    return errorResponse("NOTIFICATIONS_UNAVAILABLE", "Notifications could not be loaded.", 500);
  }
}
