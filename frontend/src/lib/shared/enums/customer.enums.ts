/**
 * Shared Enums for Customers
 * Sync với backend: backend/src/shared/enums/customer.enums.ts
 */

/**
 * Nguồn khách hàng (platform)
 */
export enum CustomerSource {
  FACEBOOK = "facebook",
  ZALO = "zalo",
  WEBSITE = "website",
  PHONE = "phone",
  MANUAL = "manual",
  OTHER = "other",
}

/**
 * Loại khách hàng
 */
export enum CustomerType {
  INDIVIDUAL = "individual",
  BUSINESS = "business",
  RETAIL = "retail",
  WHOLESALE = "wholesale",
  VIP = "vip",
}

/**
 * Trạng thái khách hàng
 */
export enum CustomerStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  BLOCKED = "blocked",
}

// Config cho UI
export const CUSTOMER_SOURCE_CONFIG = {
  [CustomerSource.FACEBOOK]: { label: "Facebook", color: "bg-blue-100 text-blue-700", icon: "📘" },
  [CustomerSource.ZALO]: { label: "Zalo", color: "bg-sky-100 text-sky-700", icon: "💬" },
  [CustomerSource.WEBSITE]: {
    label: "Website",
    color: "bg-purple-100 text-purple-700",
    icon: "🌐",
  },
  [CustomerSource.PHONE]: { label: "Điện thoại", color: "bg-green-100 text-green-700", icon: "📞" },
  [CustomerSource.MANUAL]: { label: "Thủ công", color: "bg-gray-100 text-gray-700", icon: "✏️" },
  [CustomerSource.OTHER]: { label: "Khác", color: "bg-slate-100 text-slate-700", icon: "📋" },
} as const

export const CUSTOMER_TYPE_CONFIG = {
  [CustomerType.INDIVIDUAL]: { label: "Cá nhân", color: "text-slate-600" },
  [CustomerType.BUSINESS]: { label: "Doanh nghiệp", color: "text-blue-600" },
  [CustomerType.RETAIL]: { label: "Bán lẻ", color: "text-green-600" },
  [CustomerType.WHOLESALE]: { label: "Bán sỉ", color: "text-purple-600" },
  [CustomerType.VIP]: { label: "VIP", color: "text-amber-600" },
} as const

export const CUSTOMER_STATUS_CONFIG = {
  [CustomerStatus.ACTIVE]: { label: "Hoạt động", color: "text-green-600" },
  [CustomerStatus.INACTIVE]: { label: "Ngừng hoạt động", color: "text-gray-600" },
  [CustomerStatus.BLOCKED]: { label: "Đã chặn", color: "text-red-600" },
} as const
