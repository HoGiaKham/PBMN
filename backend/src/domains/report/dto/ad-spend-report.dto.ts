import { Transform } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  ValidateNested,
} from "class-validator";
import { DailySpendDto, AccountSpendDetailWithDailyDto } from "./user-spend.dto";
import {
  parseOptionalBoolean,
  parseOptionalNumberArray,
} from "src/common/helper/dto-transform.helper";

export class AdSpendReportRequestDto {
  @IsDateString()
  fromDate: string;

  @IsDateString()
  toDate: string;

  @Transform(({ value }) => parseOptionalNumberArray(value))
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  userIds?: number[];

  @Transform(({ value }) => parseOptionalNumberArray(value))
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  adChannelIds?: number[];

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  withDetail?: boolean;
}

export class AdSpendReportRangeDto {
  fromDate: string;
  toDate: string;
}

export class AdSpendReportUserDto {
  userId: number;
  fullName: string;
  totalSpend: number;

  @ValidateNested({ each: true })
  dailySpend: DailySpendDto[];

  @IsOptional()
  @ValidateNested({ each: true })
  accounts?: AccountSpendDetailWithDailyDto[];
}

export class AdSpendReportResponseDto {
  range: AdSpendReportRangeDto;

  @ValidateNested({ each: true })
  totals: DailySpendDto[];

  @ValidateNested({ each: true })
  users: AdSpendReportUserDto[];
}

