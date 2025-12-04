import { IsDateString, IsOptional, IsString } from "class-validator";

export class UserChatStatisticRequestDto {
  @IsDateString()
  fromDate: string;

  @IsDateString()
  toDate: string;

  @IsOptional()
  @IsString()
  userId?: string;
}

export class UserChatStatisticItemDto {
  userId: string;
  fullName: string;
  messageCount: number;
  percentage: number;
}

export class UserChatStatisticGroupDto {
  groupId: string;
  groupName: string;
  totalMessages: number;
  users: UserChatStatisticItemDto[];
}

export class UserChatStatisticResponseDto {
  range: {
    fromDate: string;
    toDate: string;
  };
  groups: UserChatStatisticGroupDto[];
}

