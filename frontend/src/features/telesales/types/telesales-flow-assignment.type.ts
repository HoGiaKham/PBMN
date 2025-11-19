import { UserGroupType } from "@/features/user-group/types/user-group.type";

export interface FlowInitialStatusItem {
  statusId: string;
  groupTypes?: UserGroupType[];
}

export interface FlowInitialStatusConfig {
  default?: FlowInitialStatusItem | null;
  existingCustomer?: FlowInitialStatusItem | null;
  newCustomer?: FlowInitialStatusItem | null;
}

export interface TelesalesFlowAssignment {
  id: string;
  name: string;
  description?: string;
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
  initialStatusConfig?: FlowInitialStatusConfig | null;
  createdAt: string;
  updatedAt: string;
}

export type TelesalesFlowAssignmentDetail = TelesalesFlowAssignment;

export interface AssignmentFlowChannelOption {
  channelId: string;
  providerName: string;
  providerId?: string;
  assignedFlowId?: string;
  assignedFlowName?: string;
}

export interface CreateTelesalesFlowAssignmentPayload {
  name: string;
  description?: string;
  accountId?: string;
  isActive?: boolean;
  channelIds: string[];
  groupIds: string[];
  assignedUserIds?: string[];
  initialStatusConfig?: FlowInitialStatusConfig;
}

export type UpdateTelesalesFlowAssignmentPayload =
  Partial<CreateTelesalesFlowAssignmentPayload>;

export interface ResolveTelesalesFlowUsersPayload {
  groupIds: string[];
}

export interface AssignmentFlowUserDto {
  userId: string;
  fullName?: string | null;
  username?: string | null;
  groupIds: string[];
}

export interface FlowUserMatrixFlow {
  flowId: string;
  flowName: string;
  channelCount: number;
  activeUserCount: number;
  totalUserCount: number;
}

export interface FlowUserMatrixCell {
  flowId: string;
  included: boolean;
  enabled: boolean;
  updatedAt?: string;
}

export interface FlowUserMatrixUser {
  userId: string;
  fullName?: string | null;
  username?: string | null;
  cells: FlowUserMatrixCell[];
}

export interface FlowUserMatrixGroup {
  groupId: string;
  groupName: string;
  flows: FlowUserMatrixFlow[];
  users: FlowUserMatrixUser[];
}

