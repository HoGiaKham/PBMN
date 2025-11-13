import { IsOptional, IsString, IsNumber } from "class-validator";
import { Type } from "class-transformer";

export class GetCampaignChildrenDto {
  @Type(() => String)
  @IsString()
  internalAccountId: string;

  @Type(() => String)
  @IsString()
  internalChannelId: string;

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
