export interface FlowUserSnapshot {
  userId: string;
  fullName?: string | null;
  username?: string | null;
  groupIds: string[];
  isActive?: boolean;
}

export interface FlowInitialStatusConfig {
  defaultStatusId?: string | null;
  existingCustomerStatusId?: string | null;
  newCustomerStatusId?: string | null;
}

export interface TelesaleFlowAssignment {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  channelCount: number;
  groupCount: number;
  userCount: number;
  assignedUserIds: string[];
  availableUsersSnapshot: FlowUserSnapshot[];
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

export interface TelesaleFlowAssignmentDetail extends TelesaleFlowAssignment {}

export interface AssignmentFlowChannelOption {
  channelId: string;
  providerName: string;
  providerId?: string;
  assignedFlowId?: string;
  assignedFlowName?: string;
}

export interface CreateTelesaleFlowAssignmentPayload {
  name: string;
  description?: string;
  accountId?: string;
  isActive?: boolean;
  channelIds: string[];
  groupIds: string[];
  assignedUserIds?: string[];
  initialStatusConfig?: FlowInitialStatusConfig;
}

export interface UpdateTelesaleFlowAssignmentPayload
  extends Partial<CreateTelesaleFlowAssignmentPayload> {}

export interface ResolveTelesaleFlowUsersPayload {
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

