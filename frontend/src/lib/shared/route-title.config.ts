/**
 * Route to Title mapping
 *
 * This configuration maps application routes to their page titles.
 * It's used to dynamically set the document title based on the current route.
 *
 * Note: Routes are matched using prefix matching (startsWith), so order matters
 * for nested routes (more specific routes should come first).
 */
export const ROUTE_TITLE_MAP: Record<string, string> = {
  // Dashboard & Notification
  "/home": "Trang chủ",
  "/notification": "Trung tâm thông báo",

  // Reports
  "/report/ad-spend": "Báo cáo chi phí quảng cáo",
  "/report/order": "Báo cáo đơn hàng",
  "/report/orders": "Báo cáo đơn hàng",
  "/report/telesales-task/dashboard": "Báo cáo doanh số Sale",
  "/report/telesales-task/assignment": "Báo cáo tác nghiệp Sale",
  "/report/telesales-task/marketing": "Báo cáo doanh số Digital",
  "/report/user-chat-statistic": "Báo cáo tin nhắn",

  // System Management
  "/system": "Cấu hình hệ thống",
  "/roles": "Quản lý vai trò & quyền",
  "/users": "Quản lý người dùng",
  "/user-groups": "Quản lý nhóm người dùng",

  // Accounting
  "/accounting-flow": "Cài đặt tài khoản",
  "/accounting-orders": "Xuất hóa đơn VAT",
  "/accounting-report": "Báo cáo kế toán",

  // Category Setup
  "/addresses": "Quản lý địa chỉ",
  "/automation": "Cài đặt tự động hóa",
  "/table-config": "Thông số quảng cáo",
  "/page-welcome-message": "Cài đặt tin nhắn mẫu",
  "/template-campaign": "Cài đặt mẫu chiến dịch",
  "/my-collection": "Quản lý file phương tiện",
  "/blacklist": "Quản lý blacklist",

  // Marketing Center
  "/accounts": "Quản lý tài khoản",
  "/data-source": "Quản lý nguồn dữ liệu",
  "/ad-channels": "Quản lý chiến dịch",
  "/ads-creator": "Tạo quảng cáo",

  // Telesale
  "/telesale": "Tác nghiệp Telesale",
  "/telesale-marketing": "Tác nghiệp Marketing",
  "/telesale-workflow": "Quy trình tác nghiệp",
  "/lead-flow-users": "Nhân viên Telesale",

  // Product Management
  "/product-categories": "Danh mục loại sản phẩm",
  "/products": "Danh mục sản phẩm",

  // Order Management
  "/orders": "Quản lý đơn hàng",
  "/return-orders": "Quản lý đơn hoàn",
  "/customers": "Quản lý khách hàng",

  // Phiếu nhập kho
  "/stock-entries": "Phiếu nhập kho",
  "/stock-current": "Tồn kho hiện tại",
  "/stock-history": "Lịch sử biến động kho",

  // Multi-channel Communication
  "/channels": "Quản lý kênh chat",
  "/chat": "Tin nhắn trực tuyến",
  "/multi-chat": "Nhóm chat đa kênh",

  // Activity Logs
  "/ad-action-logs": "Lịch sử thao tác quảng cáo",
  "/ads-creator-batch": "Lịch sử tạo quảng cáo",
  "/workflow-logs": "Lịch sử xử lý",
} as const

/**
 * Get the page title for a given route path
 * Uses prefix matching (startsWith) to find the most specific match
 *
 * @param pathname - The route pathname to check
 * @returns The page title string, or null if no title is found
 */
export function getRouteTitle(pathname: string): string | null {
  // Exact match first
  if (ROUTE_TITLE_MAP[pathname]) {
    return ROUTE_TITLE_MAP[pathname]
  }

  // Prefix matching (more specific routes first)
  // Sort routes by length (descending) to match more specific routes first
  const sortedRoutes = Object.keys(ROUTE_TITLE_MAP).sort((a, b) => b.length - a.length)

  for (const route of sortedRoutes) {
    if (pathname.startsWith(route)) {
      return ROUTE_TITLE_MAP[route]
    }
  }

  return null
}
