import { Type } from "class-transformer";
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { FacebookCampaignDto } from "src/domains/facebook-domain/facebook/dto";

export class CreateFacebookCampaignDto {
  /** ID tài khoản nội bộ của bạn để tra access token */
  @Type(() => Number)
  @IsNumber()
  accountId!: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  adChannelId?: number;

  /** act_... */
  @IsString()
  @IsNotEmpty()
  providerAdChannelId!: string;

  @IsString()
  @IsOptional()
  accessToken?: string;

  @IsBoolean()
  @IsOptional()
  validateOnly?: boolean;

  @IsObject()
  @ValidateNested()
  @Type(() => FacebookCampaignDto)
  payload: FacebookCampaignDto;
}
