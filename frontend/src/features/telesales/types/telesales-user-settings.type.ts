/**
 * Attribute DTO - Thuộc tính sản phẩm (màu sắc, kích thước, etc.)
 */
export interface AttributeDto {
  id: string
  code: string
  name: string
  sortOrder: number
  values: Array<{ id: string; value: string; sortOrder: number }>
}

/**
 * Variant DTO - Biến thể sản phẩm (kết hợp các thuộc tính)
 */
export interface VariantDto {
  id: string
  name: string | null
  price: number
  stock: number
  isActive: boolean
  sku: string
  attributeValueIds: string[]
  options?: Array<{ attributeId: string; attributeValueId: string }>
}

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
  attributes?: AttributeDto[]
  variants?: VariantDto[]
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
   * Các flow mà user thuộc về (qua groups)
   * Mỗi flow đã chứa danh sách groups bên trong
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
