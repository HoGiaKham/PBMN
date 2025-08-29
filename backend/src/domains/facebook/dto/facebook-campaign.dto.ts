import {
  IsArray,
  IsEnum,
  IsISO8601,
  IsNumberString,
  IsOptional,
  IsString,
} from "class-validator";
import FacebookMarketingBaseDto from "./facebook-marketing.dto";
import {
  BuyingType,
  CampaignObjective,
  CampaignStatus,
  SpecialAdCategory,
} from "../types";

export class FacebookCampaignDto extends FacebookMarketingBaseDto {
  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;

  @IsOptional()
  @IsEnum(CampaignObjective)
  objective?: CampaignObjective;

  @IsOptional()
  @IsEnum(BuyingType)
  buying_type?: BuyingType;

  @IsOptional()
  @IsArray()
  @IsEnum(SpecialAdCategory, { each: true })
  special_ad_categories?: SpecialAdCategory[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  special_ad_category_country?: string[];

  @IsOptional()
  @IsNumberString()
  spend_cap?: string;

  @IsOptional()
  @IsISO8601()
  stop_time?: string;

  @IsOptional()
  @IsString()
  source_campaign_id?: string;
}
