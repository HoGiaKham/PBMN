import { IsObject, IsString } from "class-validator";
import {
  FacebookAdDto,
  FacebookAdsetDto,
  FacebookCampaignDto,
} from "src/domains/facebook-domain/facebook/dto";

export default class TemplateCampaignDto {
  @IsString()
  name: string;

  @IsObject()
  campaign: FacebookCampaignDto;

  @IsObject()
  adset: FacebookAdsetDto;

  @IsObject()
  ad: FacebookAdDto;
}
