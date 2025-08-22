import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { BidStrategy, BillingEvent, DestinationType, OptimizationGoal } from 'src/domains/facebook/types';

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
}
