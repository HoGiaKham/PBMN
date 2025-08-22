import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { DestinationType, OptimizationGoal } from 'src/domains/facebook/types';
import { BidStrategy } from 'src/domains/facebook/types/enums/facebook-bid-strategy.enum';
import { BillingEvent } from 'src/domains/facebook/types/enums/facebook-billing-event.enum';
import { PromotedObject } from 'src/domains/facebook/types/facebook-promoted-object.type';

export class AdsetDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsInt()
  @Min(100)
  dailyBudget!: number;

  @IsOptional()
  @IsString()
  startTime?: string; // ISO

  @IsOptional()
  @IsString()
  endTime?: string; // ISO

  @IsOptional()
  geoCountries?: string[]; // ['VN']

  @IsOptional()
  @IsInt()
  ageMin?: number;

  @IsOptional()
  @IsInt()
  ageMax?: number;

  @IsOptional()
  genders?: number[]; // [1]=Nữ, [2]=Nam

  @IsOptional()
  destinationType?: DestinationType;

  @IsOptional()
  optimizationGoal?: OptimizationGoal;

  @IsOptional()
  billingEvent?: BillingEvent;

  @IsOptional()
  bidStrategy?: BidStrategy;

  @IsOptional()
  promotedObject?: PromotedObject;
}
