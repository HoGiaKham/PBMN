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
  [CustomerSource.FACEBOOK]: {
    label: "Facebook",
    color: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  },
  [CustomerSource.ZALO]: { label: "Zalo", color: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" },
  [CustomerSource.WEBSITE]: {
    label: "Website",
    color: "bg-purple-50 text-purple-700 ring-1 ring-purple-200",
  },
  [CustomerSource.PHONE]: {
    label: "Điện thoại",
    color: "bg-green-50 text-green-700 ring-1 ring-green-200",
  },
  [CustomerSource.MANUAL]: {
    label: "Thủ công",
    color: "bg-gray-50 text-gray-700 ring-1 ring-gray-200",
  },
  [CustomerSource.OTHER]: {
    label: "Khác",
    color: "bg-slate-50 text-slate-700 ring-1 ring-slate-200",
  },
} as const

export const CUSTOMER_TYPE_CONFIG = {
  [CustomerType.INDIVIDUAL]: {
    label: "Cá nhân",
    color: "bg-slate-50 text-slate-700 ring-1 ring-slate-200",
  },
  [CustomerType.BUSINESS]: {
    label: "Doanh nghiệp",
    color: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  },
  [CustomerType.RETAIL]: {
    label: "Bán lẻ",
    color: "bg-green-50 text-green-700 ring-1 ring-green-200",
  },
  [CustomerType.WHOLESALE]: {
    label: "Bán sỉ",
    color: "bg-purple-50 text-purple-700 ring-1 ring-purple-200",
  },
  [CustomerType.VIP]: { label: "VIP", color: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" },
} as const

export const CUSTOMER_STATUS_CONFIG = {
  [CustomerStatus.ACTIVE]: { label: "Hoạt động", color: "text-green-600" },
  [CustomerStatus.INACTIVE]: { label: "Ngừng hoạt động", color: "text-gray-600" },
  [CustomerStatus.BLOCKED]: { label: "Đã chặn", color: "text-red-600" },
} as const
