// Re-export từ nguồn dữ liệu thống nhất
import {
  getGroupTypeLabel as getGroupTypeLabelOriginal,
  getGroupTypeStyle,
} from "@/features/user-group/utils/user-group-type.utils"
import type { UserGroupType } from "@/features/user-group/types"

export const getGroupTypeLabel = getGroupTypeLabelOriginal

// Alias để tương thích với code cũ - trả về object với bg và text
export function getTypeColorClasses(type: UserGroupType) {
  return { bg: getGroupTypeStyle(type), text: "" }
}
