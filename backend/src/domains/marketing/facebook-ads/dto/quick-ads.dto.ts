import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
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
  @IsArray()
  @IsString({ each: true })
  adsetGeoCountries?: string[];

  @IsOptional()
  @IsInt()
  adsetAgeMin?: number;

  @IsOptional()
  @IsInt()
  adsetAgeMax?: number;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  adsetGenders?: number[];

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
  @IsString()
  adPostId?: string;

  @IsOptional()
  @IsString()
  adPageId?: string;

  @IsOptional()
  @IsString()
  adPageAccessToken?: string;

  @IsOptional()
  @IsString()
  adMessage?: string;

  @IsOptional()
  @IsString()
  adLink?: string;

  @IsOptional()
  @IsBoolean()
  adPublishPost?: boolean;

  @IsOptional()
  adCreative?: FacebookAdCreative;
}
