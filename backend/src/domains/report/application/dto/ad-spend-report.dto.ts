import { Transform } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { DailySpendDto } from "./user-spend.dto";
import {
  parseOptionalBoolean,
  parseOptionalStringArray,
} from "src/common/helper/dto-transform.helper";

export class AdSpendReportRequestDto {
  @IsDateString()
  fromDate: string;

  @IsDateString()
  toDate: string;

  @Transform(({ value }) => parseOptionalStringArray(value))
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userIds?: string[];

  @Transform(({ value }) => parseOptionalStringArray(value))
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  adChannelIds?: string[];

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  withDetail?: boolean;

  @IsOptional()
  @IsString()
  flowId?: string;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsOptional()
  @IsString()
  userId?: string;
}

export class AdSpendReportRangeDto {
  fromDate: string;
  toDate: string;
}

export class AdSpendUserSummaryDto {
  userId: string;
  fullName: string;
  totalSpend: number;

  @ValidateNested({ each: true })
  dailySpend: DailySpendDto[];

  @IsArray()
  @IsString({ each: true })
  adChannelIds: string[];
}

export class AdSpendUsersReportResponseDto {
  range: AdSpendReportRangeDto;

  @ValidateNested({ each: true })
  totals: DailySpendDto[];

  @ValidateNested({ each: true })
  users: AdSpendUserSummaryDto[];
}

export class AdSpendChannelSummaryDto {
  adChannelId: string;
  userId: string;
  userFullName: string;
  adChannelName: string;
  adProviderId: string;
  totalSpend: number;

  @ValidateNested({ each: true })
  dailySpend: DailySpendDto[];
}

export class AdSpendChannelsReportResponseDto {
  range: AdSpendReportRangeDto;

  @ValidateNested({ each: true })
  totals: DailySpendDto[];

  @ValidateNested({ each: true })
  adChannels: AdSpendChannelSummaryDto[];
}
