// src/domains/quick-ads/dto/quick-ads.dto.ts
import { Type } from "class-transformer";
import {
  IsEnum,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { AdStatus, BillingEvent, OptimizationGoal } from "../types";
import { FacebookAdCreativeDto } from "./facebook-ad-creative.dto";
import FacebookMarketingBaseDto from "./facebook-marketing.dto";
import { FacebookPromotedObjectDto } from "./facebook-promoted-object.dto";
import { FacebookTargetingDto } from "./facebook-targeting.dto";

export class FacebookAdDto extends FacebookMarketingBaseDto {
  @IsOptional()
  @IsEnum(AdStatus)
  status?: AdStatus;

  @IsOptional()
  @IsString()
  adset_id?: string;

  @IsOptional()
  @IsString()
  campaign_id?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookAdCreativeDto)
  creative?: FacebookAdCreativeDto;

  @IsOptional()
  @IsNumberString()
  bid_amount?: string;

  @IsOptional()
  @IsEnum(OptimizationGoal)
  optimization_goal?: OptimizationGoal;

  @IsOptional()
  @IsEnum(BillingEvent)
  billing_event?: BillingEvent;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => FacebookTargetingDto)
  targeting?: FacebookTargetingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookPromotedObjectDto)
  promoted_object?: FacebookPromotedObjectDto;
}
