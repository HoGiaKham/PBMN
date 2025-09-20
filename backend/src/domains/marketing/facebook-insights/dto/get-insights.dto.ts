import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";

export enum InsightLevel {
  CAMPAIGN = "campaign",
  ADSET = "adset",
  AD = "ad",
}

export class GetFacebookInsightsDto {
  @IsNumber() internalAccountId: number;
  @IsString() accountId: string; // act_.. hoặc id
  @IsEnum(InsightLevel) level: InsightLevel;

  @IsDateString() since: string; // YYYY-MM-DD
  @IsDateString() until: string; // YYYY-MM-DD

  @IsOptional() @IsArray() fields?: string[];
  @IsOptional() @IsArray() breakdowns?: string[];
  @IsOptional() @IsArray() filtering?: Record<string, any>[];
  @IsOptional() @IsArray() campaign_ids?: string[];
  @IsOptional() @IsArray() adset_ids?: string[];
  @IsOptional() @IsArray() ad_ids?: string[];

  @IsOptional() @IsString() time_increment?: string; // '1' | '7' | 'monthly' | 'all_days'
  @IsOptional() @IsInt() @Min(1) limit?: number;
  @IsOptional() @IsString() after?: string;
  @IsOptional() @IsString() before?: string;
}
