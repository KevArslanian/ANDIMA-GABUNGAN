import { NextRequest } from "next/server";
import { getDashboardSummary } from "@/modules/crm/lib/services/dashboard-service";
import { createSuccessResponse, createErrorResponse } from "@/modules/crm/lib/api-response";

export async function GET(_req: NextRequest) {
  try {
    const summary = await getDashboardSummary();
    return createSuccessResponse(summary);
  } catch {
    return createErrorResponse("DASHBOARD_001", "Failed to load the dashboard summary", undefined, 500);
  }
}
