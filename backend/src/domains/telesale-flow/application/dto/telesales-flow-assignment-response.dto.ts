import { FlowInitialStatusConfig } from "../../domain/entities/telesales-flow-assignment.entity";

export interface TelesalesFlowAssignmentSummaryDto {
  id: string;
  name: string;
  description?: string;
  sourceCode: string;
  isActive: boolean;
  channelCount: number;
  groupCount: number;
  userCount: number;
  assignedUserIds: string[];
  channels: Array<{
    channelId: string;
    providerName?: string;
    providerId?: string;
  }>;
  groups: Array<{
    groupId: string;
    groupName?: string;
  }>;
  products: Array<{
    productId: string;
    productName?: string;
    price?: number;
  }>;
  initialStatusConfig?: FlowInitialStatusConfig | null;
  updatedAt: Date;
  createdAt: Date;
}

export interface UserResponsibilityDto {
  userId: string;
  canReceiveTasks: boolean;
  canManageTasks: boolean;
  isEnabled?: boolean;
}

/**
 * Danh sách user có quyền quản lý đơn hàng
 * Tách biệt hoàn toàn với userResponsibilities
 */
export interface ManageOrdersUserDto {
  userId: string;
  fullName?: string | null;
  username?: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface TelesalesFlowAssignmentDetailDto
  extends TelesalesFlowAssignmentSummaryDto {
  userResponsibilities?: UserResponsibilityDto[];
  manageOrdersUsers?: ManageOrdersUserDto[];
}

export interface AssignmentFlowChannelOption {
  channelId: string;
  providerName: string;
  providerId?: string;
  assignedFlowId?: string;
  assignedFlowName?: string;
}

export interface AssignmentFlowUserDto {
  userId: string;
  fullName?: string | null;
  username?: string | null;
  groups: Array<{
    groupId: string;
    role: string; // UserGroupRole: lead, manager, member
  }>;
}
