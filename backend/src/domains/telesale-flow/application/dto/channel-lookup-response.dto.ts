export interface ChannelLookupResponseDto {
  id: string;
  providerId: string;
  providerName: string;
  provider: string;
  providerCategory?: string;
  webhookStatus: string;
  syncStatus: string;
  lastSyncedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  // Flow info nếu channel đã được gán vào flow
  flowId?: string;
  flowName?: string;
  // Connector info - user kết nối channel (bất kỳ account channel nào)
  connectorId?: string;
  connectorName?: string;
  connectorUsername?: string;
  // Owner info - user có role AD_OWNER trong account channel
  ownerId?: string;
  ownerName?: string;
  ownerUsername?: string;
  // Flag để biết channel có available (chưa được gán vào flow) không
  isAvailable: boolean;
}

