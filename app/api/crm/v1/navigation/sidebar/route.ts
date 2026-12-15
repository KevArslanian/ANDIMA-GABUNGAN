import { NextRequest } from "next/server";
import { createErrorResponse, createSuccessResponse } from "@/modules/crm/lib/api-response";
import { createServerSupabaseClient } from "@/modules/crm/lib/supabase/server";
import { getCurrentUserScope } from "@/modules/crm/lib/auth/roles";

export const dynamic = "force-dynamic";

const salesExecutiveMenu = [
  { label: "Dashboard", href: "/crm/sales-executive" },
  { label: "Customer List", href: "/crm/company-list" },
  { label: "Meeting Schedule", href: "/crm/meeting-schedule" },
  { label: "Record Conversation", href: "/crm/record-conversation" },
  { label: "Monitoring Task of Field Agent", href: "/crm/task-of-field-agent" },
  { label: "Manage Field Agent Accounts", href: "/crm/field-agent-management" },
];

const managerCustomerSuccessMenu = [
  { label: "Dashboard", href: "/crm/manager-customer-success" },
  { label: "Customer List", href: "/crm/company-list" },
  { label: "Meeting Schedule", href: "/crm/meeting-schedule" },
  { label: "Record Conversation", href: "/crm/record-conversation" },
  { label: "Manage Accounts", href: "/crm/field-agent-management" },
];

const fieldAgentMenu = [
  { label: "Field Agent Dashboard", href: "/crm/field-agent?tab=dashboard" },
  { label: "My Tasks", href: "/crm/field-agent?tab=tasks" },
  { label: "Field Reports", href: "/crm/field-agent?tab=history" },
];

const sidebarCache = new Map<string, { data: any; expiresAt: number }>();

export async function GET(_request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return createErrorResponse("DATABASE_001", "Database client unavailable", undefined, 503);

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return createErrorResponse("AUTH_001", "Authentication is required", undefined, 401);

    const userScope = await getCurrentUserScope(supabase);
    if (!userScope) return createErrorResponse("AUTH_001", "Authentication is required", undefined, 401);

    // Keyed by role too: a position change must not serve the previous role's menu.
    const cacheKey = `${user.id}:${userScope.role}`;
    const cached = sidebarCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      const response = createSuccessResponse(cached.data);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }

    const isFieldAgent = userScope.role === "field_agent";
    const isManager = !isFieldAgent && userScope.isManager;
    const roleTitle = isFieldAgent
      ? "Field Agent"
      : isManager
        ? "Manager of Customer Success"
        : "Sales Executive";
    const sectionHref = isFieldAgent
      ? "/crm/field-agent"
      : isManager
        ? "/crm/manager-customer-success"
        : "/crm/sales-executive";
    const submenus = isFieldAgent
      ? fieldAgentMenu
      : isManager
        ? managerCustomerSuccessMenu
        : salesExecutiveMenu;

    const crmChildren = [
      {
        label: roleTitle,
        href: sectionHref,
        children: submenus,
      },
    ];

    const data = {
      role: userScope.role,
      roleTitle,
      isManager,
      isFieldAgent,
      name: userScope.name,
      // Flat fields consumed by components/dashboard/Sidebar.tsx
      menuLabel: "CRM",
      sectionHref,
      submenuItems: submenus.map((item) => ({ name: item.label, href: item.href })),
      menu: [
        { label: "CRM", href: null, children: crmChildren },
      ],
    };

    sidebarCache.set(cacheKey, { data, expiresAt: Date.now() + 60_000 });

    const response = createSuccessResponse(data);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return createErrorResponse("NAV_001", "Failed to load navigation menu", undefined, 500);
  }
}
