// src/domains/facebook/facebook-campaigns/dto/create-facebook-campaign.dto.ts
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { CampaignObjective, SpecialAdCategory } from '../../types';
import { CampaignStatus } from '../types/facebook-campaigns.type';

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

  @IsEnum(CampaignObjective)
  objective!: CampaignObjective;

  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus = CampaignStatus.PAUSED;

  /** Bỏ trống nếu không thuộc danh mục đặc biệt */
  @IsOptional()
  @IsArray()
  special_ad_categories?: SpecialAdCategory[] = [];

  /** Tuỳ trường hợp Meta yêu cầu (ví dụ US) */
  @IsOptional()
  @IsString()
  special_ad_category_country?: string;
}
