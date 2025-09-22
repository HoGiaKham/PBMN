// src/domains/quick-ads/dto/quick-ads.dto.ts
import { Type } from "class-transformer";
import {
  IsInt,
  IsNotEmpty,
  IsObject,
  IsString,
  ValidateNested,
} from "class-validator";
import {
  FacebookAdDto,
  FacebookAdsetDto,
  FacebookCampaignDto,
} from "src/domains/facebook-domain/facebook/dto";

export class QuickAdsDto {
  /** meta */
  @Type(() => Number)
  @IsInt()
  internalAccountId!: number;

  @Type(() => Number)
  @IsInt()
  internalAdChannelId!: number;

  @IsNotEmpty()
  @IsString()
  adAccountId!: string;

  /** nested campaign */
  @IsObject()
  @ValidateNested()
  @Type(() => FacebookCampaignDto)
  campaign!: FacebookCampaignDto;

  /** nested adset */
  @IsObject()
  @ValidateNested()
  @Type(() => FacebookAdsetDto)
  adset!: FacebookAdsetDto;

  /** nested ad */
  @IsObject()
  @ValidateNested()
  @Type(() => FacebookAdDto)
  ad!: FacebookAdDto;
}
