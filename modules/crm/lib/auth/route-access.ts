import type { CrmRole } from "./roles";

/**
 * Single role-to-route table for dashboard pages.
 * Unlisted /dashboard paths are denied on purpose: register every new page here.
 */
const DASHBOARD_ROUTES: ReadonlyArray<{ prefix: string; roles: readonly CrmRole[] }> = [
  { prefix: "/crm/sales-executive", roles: ["sales_executive"] },
  { prefix: "/crm/manager-customer-success", roles: ["manager_customer_success"] },
  { prefix: "/crm/field-agent", roles: ["field_agent"] },
  { prefix: "/crm/company-list", roles: ["manager_customer_success", "sales_executive"] },
  { prefix: "/crm/meeting-schedule", roles: ["manager_customer_success", "sales_executive"] },
  { prefix: "/crm/record-conversation", roles: ["manager_customer_success", "sales_executive"] },
  { prefix: "/crm/task-of-field-agent", roles: ["manager_customer_success", "sales_executive"] },
  { prefix: "/crm/field-agent-management", roles: ["manager_customer_success", "sales_executive"] },
  { prefix: "/crm/field-agent-access", roles: ["manager_customer_success", "sales_executive"] },
  { prefix: "/crm/need-backup", roles: ["manager_customer_success"] },
  { prefix: "/crm/profile", roles: ["manager_customer_success", "sales_executive", "field_agent"] },
  { prefix: "/crm/settings", roles: ["manager_customer_success", "sales_executive", "field_agent"] },
];

export const ROLE_HOME: Record<CrmRole, string> = {
  manager_customer_success: "/crm/manager-customer-success",
  sales_executive: "/crm/sales-executive",
  field_agent: "/crm/field-agent",
};

export function roleHome(role: CrmRole): string {
  return ROLE_HOME[role];
}

export function canAccessPath(role: CrmRole, pathname: string): boolean {
  const clean = (pathname.split("?")[0] || "").replace(/\/+$/, "") || "/crm";
  if (clean === "/crm") return true;

  const rule = DASHBOARD_ROUTES
    .filter((entry) => clean === entry.prefix || clean.startsWith(`${entry.prefix}/`))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0];

  if (!rule) return false;
  return rule.roles.includes(role);
}
