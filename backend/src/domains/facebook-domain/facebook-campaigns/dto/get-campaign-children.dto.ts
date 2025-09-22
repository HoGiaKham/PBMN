import { IsOptional, IsString, IsNumber } from "class-validator";
import { Type } from "class-transformer";

export class GetCampaignChildrenDto {
  @Type(() => Number)
  @IsNumber()
  internalAccountId: number;

  @Type(() => Number)
  @IsNumber()
  internalChannelId: number;

  // campaignId được set lại trong controller từ @Param
  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  campaignFields?: string;

  @IsOptional()
  @IsString()
  adsetFields?: string;

  @IsOptional()
  @IsString()
  adFields?: string;
}
