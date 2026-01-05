export interface UserChannelDto {
  channelId: string;
  providerId: string;
  providerName: string;
  flowId?: string;
  flowName?: string;
}

export interface UserFlowDataDto {
  id: string;
  name?: string | null;
  type: string;
  flowId?: string;
  flowName?: string;
  isActive: boolean;
  approveStatus: string;
  metadata?: Record<string, any> | null;
}

export interface UserChannelsAndFlowDataResponseDto {
  channels: UserChannelDto[];
  flowData: UserFlowDataDto[];
}

