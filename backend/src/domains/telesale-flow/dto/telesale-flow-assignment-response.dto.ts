import {
  FlowInitialStatusConfig,
  FlowUserSnapshot,
} from "../entities/telesale-flow-assignment.entity";

export interface TelesaleFlowAssignmentSummaryDto {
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
  updatedAt: Date;
  createdAt: Date;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface TelesaleFlowAssignmentDetailDto
  extends TelesaleFlowAssignmentSummaryDto {}

export interface AssignmentFlowChannelOption {
  channelId: string;
  providerName: string;
  providerId?: string;
  assignedFlowId?: string;
  assignedFlowName?: string;
}

export interface AssignmentFlowUserDto extends FlowUserSnapshot {
  username?: string | null;
  fullName?: string | null;
}

