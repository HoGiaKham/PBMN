import { UserGroupRole, UserGroupType } from "@/features/user-group/types/user-group.type"

export interface FlowInitialStatusItem {
  statusId: string
  groupTypes?: UserGroupType[]
}

export interface FlowInitialStatusConfig {
  default?: FlowInitialStatusItem | null
  existingCustomer?: FlowInitialStatusItem | null
  newCustomer?: FlowInitialStatusItem | null
}

export interface TelesalesFlowAssignment {
  id: string
  name: string
  description?: string
  sourceCode: string
  isActive: boolean
  channelCount: number
  groupCount: number
  userCount: number
  assignedUserIds: string[]
  channels: Array<{
    channelId: string
    providerName?: string
    providerId?: string
  }>
  groups: Array<{
    groupId: string
    groupName?: string
  }>
  products: Array<{
    productId: string
    productName?: string
    price?: number
  }>
  initialStatusConfig?: FlowInitialStatusConfig | null
  createdAt: string
  updatedAt: string
}

/**
 * Danh sách user có quyền quản lý đơn hàng
 * Tách biệt hoàn toàn với userResponsibilities
 */
export interface ManageOrdersUser {
  userId: string
  fullName?: string | null
  username?: string | null
}

export interface TelesalesFlowAssignmentDetail extends TelesalesFlowAssignment {
  userResponsibilities?: UserResponsibility[]
  manageOrdersUsers?: ManageOrdersUser[]
}

export interface AssignmentFlowChannelOption {
  channelId: string
  providerName: string
  providerId?: string
  assignedFlowId?: string
  assignedFlowName?: string
}

export interface UserResponsibility {
  userId: string
  canReceiveTasks?: boolean
  canManageTasks?: boolean
  isEnabled?: boolean
}

/**
 * User permission trong flow
 */
export interface UserPermission {
  userId: string
  canManageOrders?: boolean
}

export interface CreateTelesalesFlowAssignmentPayload {
  name: string
  description?: string
  sourceCode: string
  isActive?: boolean
  channelIds: string[]
  groupIds: string[]
  productIds?: string[]
  assignedUserIds?: string[]
  initialStatusConfig?: FlowInitialStatusConfig
  userResponsibilities?: UserResponsibility[]
  /**
   * Danh sách permissions của user trong flow
   * Hỗ trợ các permission như canManageOrders và có thể mở rộng thêm
   * Tách biệt hoàn toàn với userResponsibilities
   */
  userPermissions?: UserPermission[]
}

export type UpdateTelesalesFlowAssignmentPayload = Partial<CreateTelesalesFlowAssignmentPayload>

export interface ResolveTelesalesFlowUsersPayload {
  groupIds: string[]
}

export interface AssignmentFlowUserDto {
  userId: string
  fullName?: string | null
  username?: string | null
  groups: Array<{
    groupId: string
    role: UserGroupRole
  }>
}

export interface FlowUserMatrixFlow {
  flowId: string
  flowName: string
  channelCount: number
  activeUserCount: number
  totalUserCount: number
}

export interface FlowUserMatrixCell {
  flowId: string
  included: boolean
  enabled: boolean
  updatedAt?: string
}

export interface FlowUserMatrixUser {
  userId: string
  fullName?: string | null
  username?: string | null
  cells: FlowUserMatrixCell[]
}

export interface FlowUserMatrixGroup {
  groupId: string
  groupName: string
  flows: FlowUserMatrixFlow[]
  users: FlowUserMatrixUser[]
}

export interface ChannelLookupResponse {
  id: string
  providerId: string
  providerName: string
  provider: string
  providerCategory?: string
  webhookStatus: string
  syncStatus: string
  lastSyncedAt?: string
  createdAt: string
  updatedAt: string
  flowId?: string
  flowName?: string
  connectorId?: string
  connectorName?: string
  connectorUsername?: string
  ownerId?: string
  ownerName?: string
  ownerUsername?: string
  isAvailable: boolean
}

export interface ManagedChannelDto {
  id: string;
  providerName: string;
  providerId: string;
  provider: string;
  providerCategory?: string;
  syncStatus: string;
  flowId: string | null;
  ownerUserId: string | null;
}

export interface ChannelConnectedUser {
  userId: string
  username?: string
  fullName?: string
  roles: string[]
  isOwner: boolean
}
