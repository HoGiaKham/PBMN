import { TelesalesFlowDataType } from "../../../telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

export interface FlowDataSourceChannelDto {
  channelId: string;
  providerId: string;
  providerName: string;
}

export interface FlowDataSourceSourceDto {
  id: string;
  name: string | null;
  type: TelesalesFlowDataType;
  userId: string;
  isActive: boolean;
  approveStatus: ApproveStatus;
  metadata: Record<string, any> | null;
}

export interface FlowDataSourceResponseDto {
  channels: FlowDataSourceChannelDto[];
  sources: FlowDataSourceSourceDto[];
}

