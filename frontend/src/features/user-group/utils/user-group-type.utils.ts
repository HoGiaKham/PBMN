import { UserGroupType } from "../types"

/**
 * Map labels cho các loại nhóm
 */
const GROUP_TYPE_LABELS: Record<UserGroupType, string> = {
  [UserGroupType.DIGITAL_MARKETING]: "Digital Marketing",
  [UserGroupType.SALE]: "Bán hàng",
  [UserGroupType.CUSTOMER_SERVICE]: "Chăm sóc khách hàng",
  [UserGroupType.HR]: "Nhân sự",
  [UserGroupType.ADMIN]: "Quản trị",
  [UserGroupType.SUPPORT]: "Hỗ trợ",
  [UserGroupType.FINANCE]: "Tài chính",
  [UserGroupType.OPERATIONS]: "Vận hành",
  [UserGroupType.OTHER]: "Khác",
}

/**
 * Map styles cho các loại nhóm
 */
const GROUP_TYPE_STYLES: Record<UserGroupType, string> = {
  [UserGroupType.DIGITAL_MARKETING]: "bg-purple-50 text-purple-700 ring-1 ring-purple-200",
  [UserGroupType.SALE]: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  [UserGroupType.CUSTOMER_SERVICE]: "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200",
  [UserGroupType.HR]: "bg-pink-50 text-pink-700 ring-1 ring-pink-200",
  [UserGroupType.ADMIN]: "bg-red-50 text-red-700 ring-1 ring-red-200",
  [UserGroupType.SUPPORT]: "bg-green-50 text-green-700 ring-1 ring-green-200",
  [UserGroupType.FINANCE]: "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200",
  [UserGroupType.OPERATIONS]: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  [UserGroupType.OTHER]: "bg-gray-50 text-gray-700 ring-1 ring-gray-200",
}

/**
 * Lấy label của loại nhóm
 */
export function getGroupTypeLabel(type: UserGroupType): string {
  return GROUP_TYPE_LABELS[type] || type
}

/**
 * Lấy style classes của loại nhóm
 */
export function getGroupTypeStyle(type: UserGroupType): string {
  return GROUP_TYPE_STYLES[type] || GROUP_TYPE_STYLES[UserGroupType.OTHER]
}

/**
 * Danh sách options cho dropdown/select
 */
export const GROUP_TYPE_OPTIONS = Object.values(UserGroupType).map((type) => ({
  value: type,
  label: getGroupTypeLabel(type),
}))

