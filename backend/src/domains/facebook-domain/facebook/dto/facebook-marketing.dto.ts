import {
  IsEnum,
  IsISO8601,
  IsNumberString,
  IsOptional,
  IsString,
} from "class-validator";
import { BidStrategy, EffectiveStatus } from "../types";

export default class FacebookMarketingBaseDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  account_id?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(EffectiveStatus)
  effective_status?: EffectiveStatus;

  @IsOptional()
  @IsEnum(BidStrategy)
  bid_strategy?: BidStrategy;

  @IsOptional()
  @IsNumberString()
  daily_budget?: string;

  @IsOptional()
  @IsNumberString()
  lifetime_budget?: string;

  @IsOptional()
  @IsNumberString()
  budget_remaining?: string;

  @IsOptional()
  @IsISO8601()
  start_time?: string;

  @IsOptional()
  @IsISO8601()
  created_time?: string;

  @IsOptional()
  @IsISO8601()
  updated_time?: string;
}
