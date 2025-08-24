import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsString,
  ValidateNested,
} from 'class-validator';
import { AdDto } from '../../facebook-ads/dto/ad.dto';
import { AdsetDto } from '../../facebook-adsets/dto/adset.dto';
import { CampaignDto } from '../../facebook-campaigns/dto/campaign.dto';
import { FacebookObjectStorySpec } from 'src/domains/facebook/types';

export class AdCreativeDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  objectStorySpec: FacebookObjectStorySpec;
}

export class QuickAdsDto {
  // ad account nội bộ (map tới token người dùng trong DB của bạn)
  @IsNotEmpty()
  @IsNumber()
  internalAccountId!: number;

  // ad account nội bộ (map tới token người dùng trong DB của bạn)
  @IsNotEmpty()
  @IsNumber()
  internalAdChannelId!: number;

  // ad account id dạng act_xxx
  @IsNotEmpty()
  @IsString()
  adAccountId!: string;

  @ValidateNested()
  @Type(() => CampaignDto)
  campaign!: CampaignDto;

  @ValidateNested()
  @Type(() => AdsetDto)
  adset!: AdsetDto;

  @ValidateNested()
  @Type(() => AdDto)
  ad!: AdDto;

  @ValidateNested()
  @Type(() => AdCreativeDto)
  adCreative!: AdCreativeDto;
}
