import { PERMISSIONS } from "./permission.constants"

/**
 * Route to Permission mapping
 *
 * This configuration maps application routes to their required permissions.
 * It's used by both server-side (proxy.ts) and client-side (AppSidebarMenu.tsx)
 * to enforce access control.
 *
 * Note: Routes are matched using prefix matching (startsWith), so order matters
 * for nested routes (more specific routes should come first).
 */
export const ROUTE_PERMISSION_MAP: Record<string, string> = {
  // Dashboard & Notification
  "/home": PERMISSIONS.MAIN_DASHBOARD,
  "/notification": PERMISSIONS.MAIN_NOTIFICATION,

  // Reports
  "/report/ad-spend": PERMISSIONS.MAIN_REPORT_AD_SPEND,
  "/report/order": PERMISSIONS.MAIN_REPORT_ORDER,
  "/report/orders": PERMISSIONS.MAIN_ORDER_REPORT,
  "/report/telesales-task/dashboard": PERMISSIONS.MAIN_REPORT_TELESALES_TASK,
  "/report/telesales-task/assignment": PERMISSIONS.MAIN_REPORT_TELESALES_TASK,
  "/report/telesales-task/marketing": PERMISSIONS.MAIN_REPORT_TELESALES_TASK_MARKETING,
  "/report/user-chat-statistic": PERMISSIONS.MAIN_REPORT_USER_CHAT_STATISTIC,

  // System Management
  "/system": PERMISSIONS.ADMIN_SYSTEM,
  "/roles": PERMISSIONS.MAIN_SYSTEM_ROLE,
  "/users": PERMISSIONS.MAIN_SYSTEM_USER,
  "/user-groups": PERMISSIONS.MAIN_SYSTEM_USER_GROUP,

  // Accounting
  "/accounting-flow": PERMISSIONS.MAIN_ACCOUNTING,
  "/accounting-orders": PERMISSIONS.MAIN_ACCOUNTING_ORDERS,
  "/accounting-report": PERMISSIONS.MAIN_ACCOUNTING_REPORT,

  // Category Setup
  "/addresses": PERMISSIONS.MAIN_AUTOMATION,
  "/automation": PERMISSIONS.MAIN_AUTOMATION,
  "/table-config": PERMISSIONS.MAIN_MARKETING_ADS_METRIC,
  "/page-welcome-message": PERMISSIONS.MAIN_MARKETING_PAGE_WELCOME_MESSAGE,
  "/template-campaign": PERMISSIONS.MAIN_MARKETING_TEMPLATE_CAMPAIGN,
  "/my-collection": PERMISSIONS.MAIN_MEDIA,
  "/blacklist": PERMISSIONS.MAIN_BLACKLIST,

  // Marketing Center
  "/accounts": PERMISSIONS.MAIN_ACCOUNT,
  "/data-source": PERMISSIONS.MAIN_ACCOUNT,
  "/ad-channels": PERMISSIONS.MAIN_MARKETING_AD_CHANNELS,
  "/ads-creator": PERMISSIONS.MAIN_MARKETING_ADS_CREATOR,

  // Telesale
  "/telesale": PERMISSIONS.MAIN_TELESALE_TASK,
  "/telesale-marketing": PERMISSIONS.MAIN_TELESALE_TASK_MARKETING,
  "/telesale-workflow": PERMISSIONS.MAIN_TELESALE_WORKFLOW,
  "/lead-flow-users": PERMISSIONS.MAIN_TELESALE_USER,

  // Product Management
  "/product-categories": PERMISSIONS.MAIN_PRODUCT_CATEGORY,
  "/products": PERMISSIONS.MAIN_PRODUCT_LIST,

  // Order Management
  "/orders": PERMISSIONS.MAIN_ORDER_LIST,
  "/return-orders": PERMISSIONS.MAIN_RETURN_ORDER,
  "/customers": PERMISSIONS.MAIN_CUSTOMER_LIST,

  // Multi-channel Communication
  "/channels": PERMISSIONS.MAIN_MESSAGING_CHANNELS,
  "/chat": PERMISSIONS.MAIN_MESSAGING_CHAT,
  "/multi-chat": PERMISSIONS.MAIN_MESSAGING_MULTI_CHAT,

  // Activity Logs
  "/ad-action-logs": PERMISSIONS.ADMIN_LOG_AD_ACTION,
  "/ads-creator-batch": PERMISSIONS.ADMIN_LOG_ADS_CREATOR_BATCH,
  "/workflow-logs": PERMISSIONS.ADMIN_LOG_WORKFLOW,
} as const

/**
 * Get the required permission for a given route path
 * Uses prefix matching (startsWith) to find the most specific match
 *
 * @param pathname - The route pathname to check
 * @returns The required permission string, or null if no permission is required
 */
export function getRequiredPermission(pathname: string): string | null {
  // Exact match first
  if (ROUTE_PERMISSION_MAP[pathname]) {
    return ROUTE_PERMISSION_MAP[pathname]
  }

  // Prefix matching (more specific routes first)
  // Sort routes by length (descending) to match more specific routes first
  const sortedRoutes = Object.keys(ROUTE_PERMISSION_MAP).sort((a, b) => b.length - a.length)

  for (const route of sortedRoutes) {
    if (pathname.startsWith(route)) {
      return ROUTE_PERMISSION_MAP[route]
    }
  }

  return null
}
