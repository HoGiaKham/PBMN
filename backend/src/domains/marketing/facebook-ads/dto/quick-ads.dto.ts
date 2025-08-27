import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { FacebookTargetingDto } from 'src/domains/facebook/dto';
import {
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  DestinationType,
  FacebookAdCreative,
  OptimizationGoal,
  PromotedObject,
} from 'src/domains/facebook/types';

export class QuickAdsDto {
  /** meta */
  @IsInt()
  internalAccountId!: number;

  @IsInt()
  internalAdChannelId!: number;

  @IsNotEmpty()
  @IsString()
  adAccountId!: string;

  /** campaign */
  @IsNotEmpty()
  @IsString()
  campaignName!: string;

  @IsEnum(CampaignObjective)
  campaignObjective!: CampaignObjective;

  /** adset */
  @IsNotEmpty()
  @IsString()
  adsetName!: string;

  @IsInt()
  @Min(100)
  adsetDailyBudget!: number;

  @IsOptional()
  @IsString()
  adsetStartTime?: string; // ISO string

  @IsOptional()
  @IsString()
  adsetEndTime?: string; // ISO string

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => FacebookTargetingDto)
  targeting?: FacebookTargetingDto;

  @IsOptional()
  @IsEnum(DestinationType)
  adsetDestinationType?: DestinationType;

  @IsOptional()
  @IsEnum(OptimizationGoal)
  adsetOptimizationGoal?: OptimizationGoal;

  @IsOptional()
  @IsEnum(BillingEvent)
  adsetBillingEvent?: BillingEvent;

  @IsOptional()
  @IsEnum(BidStrategy)
  adsetBidStrategy?: BidStrategy;

  @IsOptional()
  adsetPromotedObject!: PromotedObject;

  /** ad */
  @IsNotEmpty()
  @IsString()
  adName!: string;

  @IsOptional()
  adCreative?: FacebookAdCreative;
}
