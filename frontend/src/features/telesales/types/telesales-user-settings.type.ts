/**
 * User info trong group
 */
export interface UserInGroup {
  userId: string
  fullName?: string | null
  username?: string | null
}

/**
 * Group info với users
 */
export interface GroupWithUsers {
  groupId: string
  groupName: string
  groupType: string
  users: UserInGroup[]
}

/**
 * Product info trong flow
 */
export interface ProductInFlow {
  productId: string
  productName?: string | null
  price?: number | null
  unit?: string | null
  categoryName?: string | null
}

/**
 * Flow info với groups và users
 */
export interface FlowWithGroups {
  flowId: string
  flowName: string
  groups: GroupWithUsers[]
  products: ProductInFlow[]
}

/**
 * Activity DTO tối ưu từ backend - chỉ các field cần thiết
 */
export interface ActivityByStatus {
  id: string
  actionId: string
  toStatusId: string
  action: {
    id: string
    label: string
  }
  toStatus: {
    id: string
    label: string
  }
  metadata?: any
}

/**
 * Status info
 */
export interface StatusInSettings {
  id: string
  code: string
  label: string
  description?: string | null
  isActive: boolean
  metadata?: Record<string, any> | null
}

/**
 * Response type cho user settings
 */
export interface TelesalesUserSettings {
  /**
   * Các group mà user thuộc về
   */
  groups: GroupWithUsers[]

  /**
   * Các flow mà user thuộc về (qua groups)
   */
  flows: FlowWithGroups[]

  /**
   * Activity mapping theo fromStatusId để frontend dễ lookup
   * Key: fromStatusId (hoặc "null" nếu không có fromStatus)
   * Value: Array các activities có thể thực hiện từ status đó
   */
  activitiesByStatus: Record<string, ActivityByStatus[]>

  /**
   * Tất cả các statuses (chỉ lấy active)
   */
  statuses: StatusInSettings[]
}

