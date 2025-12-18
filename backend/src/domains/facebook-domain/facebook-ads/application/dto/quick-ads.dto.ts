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
  @Type(() => String)
  @IsString()
  internalAccountId!: string;

  @Type(() => String)
  @IsString()
  internalAdChannelId!: string;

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
