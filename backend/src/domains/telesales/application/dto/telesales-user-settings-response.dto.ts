/**
 * User info trong group
 */
export interface UserInGroupDto {
  userId: string;
  fullName?: string | null;
  username?: string | null;
}

/**
 * Group info với users
 */
export interface GroupWithUsersDto {
  groupId: string;
  groupName: string;
  groupType: string;
  users: UserInGroupDto[];
}

/**
 * Attribute value info
 */
export interface AttributeValueDto {
  id: string;
  value: string;
  sortOrder: number;
}

/**
 * Attribute info
 */
export interface AttributeDto {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  values: AttributeValueDto[];
}

/**
 * Variant option info
 */
export interface VariantOptionDto {
  attributeId: string;
  attributeValueId: string;
}

/**
 * Variant info
 */
export interface VariantDto {
  id: string;
  name: string | null;
  price: number;
  stock: number;
  isActive: boolean;
  sku: string | null;
  attributeValueIds: string[];
  options?: VariantOptionDto[];
}

/**
 * Product info trong flow
 */
export interface ProductInFlowDto {
  productId: string;
  productName?: string | null;
  price?: number | null;
  unit?: string | null;
  categoryName?: string | null;
  attributes?: AttributeDto[];
  variants?: VariantDto[];
}

/**
 * Flow data info
 */
export interface FlowDataDto {
  id: string;
  name?: string | null;
  type: string;
  isActive: boolean;
  approveStatus: string;
  metadata?: Record<string, any> | null;
}

/**
 * Flow info với groups và users
 */
export interface FlowWithGroupsDto {
  flowId: string;
  flowName: string;
  groups: GroupWithUsersDto[];
  products: ProductInFlowDto[];
  flowData: FlowDataDto[]; // Các nguồn dữ liệu thuộc flow này
}

/**
 * Activity DTO tối ưu cho frontend - chỉ giữ các field cần thiết
 */
export interface TelesalesTaskActivityDto {
  id: string;
  actionId: string;
  toStatusId: string;
  action: {
    id: string;
    label: string;
  };
  toStatus: {
    id: string;
    label: string;
  };
  metadata?: any;
}

/**
 * Status info
 */
export interface StatusDto {
  id: string;
  code: string;
  label: string;
  description?: string | null;
  isActive: boolean;
  metadata?: Record<string, any> | null;
}

/**
 * Response DTO cho user settings
 */
export class TelesalesUserSettingsResponseDto {
  /**
   * Các group mà user thuộc về
   */
  // groups: GroupWithUsersDto[];

  /**
   * Các flow mà user thuộc về (qua groups)
   */
  flows: FlowWithGroupsDto[];

  /**
   * Activity mapping theo fromStatusId để frontend dễ lookup
   * Key: fromStatusId (hoặc "null" nếu không có fromStatus)
   * Value: Array các activities có thể thực hiện từ status đó (đã filter isActive = true)
   */
  activitiesByStatus: Record<string, TelesalesTaskActivityDto[]>;

  /**
   * Tất cả các statuses (chỉ lấy active)
   */
  statuses: StatusDto[];
}
