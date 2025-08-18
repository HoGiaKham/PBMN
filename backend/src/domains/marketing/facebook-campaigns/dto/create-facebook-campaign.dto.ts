// src/domains/facebook/facebook-campaigns/dto/create-facebook-campaign.dto.ts
import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export enum FbObjective {
  OUTCOME_AWARENESS = 'OUTCOME_AWARENESS',
  OUTCOME_TRAFFIC = 'OUTCOME_TRAFFIC',
  OUTCOME_ENGAGEMENT = 'OUTCOME_ENGAGEMENT',
  OUTCOME_LEADS = 'OUTCOME_LEADS',
  OUTCOME_APP_PROMOTION = 'OUTCOME_APP_PROMOTION',
  OUTCOME_SALES = 'OUTCOME_SALES',
}

export enum FbCampaignStatus {
  PAUSED = 'PAUSED',
  ACTIVE = 'ACTIVE',
}

export enum FbSpecialCategory {
  CREDIT = 'CREDIT',
  EMPLOYMENT = 'EMPLOYMENT',
  HOUSING = 'HOUSING',
  ISSUES_ELECTIONS_POLITICS = 'ISSUES_ELECTIONS_POLITICS',
}

export class CreateFacebookCampaignDto {
  /** ID tài khoản nội bộ của bạn để tra access token */
  @Type(() => Number)
  @IsNumber()
  internalAccountId!: number;

  /** act_123 hoặc 123 */
  @IsString()
  @IsNotEmpty()
  accountId!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEnum(FbObjective)
  objective!: FbObjective;

  @IsOptional()
  @IsEnum(FbCampaignStatus)
  status?: FbCampaignStatus = FbCampaignStatus.PAUSED;

  /** Bỏ trống nếu không thuộc danh mục đặc biệt */
  @IsOptional()
  @IsArray()
  special_ad_categories?: FbSpecialCategory[] = [];

  /** Tuỳ trường hợp Meta yêu cầu (ví dụ US) */
  @IsOptional()
  @IsString()
  special_ad_category_country?: string;
}
