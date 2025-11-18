export interface FlowUserMatrixFlowDto {
  flowId: string;
  flowName: string;
  channelCount: number;
  activeUserCount: number;
  totalUserCount: number;
}

export interface FlowUserMatrixCellDto {
  flowId: string;
  included: boolean;
  enabled: boolean;
  updatedAt?: Date;
}

export interface FlowUserMatrixUserDto {
  userId: string;
  fullName?: string | null;
  username?: string | null;
  cells: FlowUserMatrixCellDto[];
}

export interface FlowUserMatrixGroupDto {
  groupId: string;
  groupName: string;
  flows: FlowUserMatrixFlowDto[];
  users: FlowUserMatrixUserDto[];
}


