// src/domains/quick-ads/dto/quick-ads.dto.ts
import { Type } from "class-transformer";
import {
  IsEnum,
  IsISO8601,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

import { FacebookTargetingDto } from "src/domains/facebook-domain/facebook/dto"; // DTO nhắm mục tiêu bạn đã có
import {
  AdsetStatus,
  BillingEvent,
  DestinationType,
  OptimizationGoal,
  PromotedObject,
} from "../types";
import FacebookMarketingBaseDto from "./facebook-marketing.dto";

/* ========== ADSET ========== */
export class FacebookAdsetDto extends FacebookMarketingBaseDto {
  @IsOptional()
  @IsEnum(AdsetStatus)
  status?: AdsetStatus;

  @IsOptional()
  @IsString()
  campaign_id?: string;

  @IsOptional()
  @IsNumberString()
  bid_amount?: string | null;

  @IsOptional()
  @IsISO8601()
  end_time?: string | null;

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
  promoted_object?: PromotedObject;

  @IsOptional()
  @IsString()
  source_adset_id?: string | null;

  @IsOptional()
  @IsEnum(DestinationType)
  destination_type?: DestinationType;
}
