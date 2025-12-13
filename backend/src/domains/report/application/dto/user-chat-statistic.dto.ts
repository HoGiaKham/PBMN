import { IsDateString, IsOptional, IsString } from "class-validator";

export class UserChatStatisticRequestDto {
  @IsDateString()
  fromDate: string;

  @IsDateString()
  toDate: string;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsOptional()
  @IsString()
  channelId?: string;
}

export class ChannelStatisticDto {
  channelId: string;
  providerId: string;
  providerName: string;
  messageCount: number;
}

export class UserChatStatisticItemDto {
  userId: string;
  fullName: string;
  messageCount: number;
  percentage: number;
  channels?: ChannelStatisticDto[];
}

export class UserChatStatisticGroupDto {
  groupId: string;
  groupName: string;
  totalMessages: number;
  users: UserChatStatisticItemDto[];
  channels?: ChannelStatisticDto[];
}

export class UserChatStatisticResponseDto {
  range: {
    fromDate: string;
    toDate: string;
  };
  groups: UserChatStatisticGroupDto[];
}

export class GroupListItemDto {
  groupId: string;
  groupName: string;
}

export class ChannelListItemDto {
  channelId: string;
  providerId: string;
  providerName: string;
}

export class GetGroupsResponseDto {
  groups: GroupListItemDto[];
}

export class GetChannelsResponseDto {
  channels: ChannelListItemDto[];
}
