import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { DevicePlatform } from "src/domains/facebook-domain/facebook/types";
import { PageWelcomeMessage } from "src/domains/page-welcome-message/domain/entities/page-welcome-message.entity";
import { TemplateCampaign } from "src/domains/template-campaigns/domain/entities/template-campaign.entity";

export class BatchItemMediaDto {
  @IsString()
  id!: string;

  @IsString()
  url!: string;

  @IsString()
  image!: string;
}

export class BatchItemImageDto {
  @IsString()
  url!: string;

  @IsString()
  hash!: string;
}

export class BatchItemDto {
  @ValidateNested()
  @Type(() => BatchItemMediaDto)
  media: BatchItemMediaDto;

  @ValidateNested()
  @Type(() => BatchItemImageDto)
  @IsOptional()
  image?: BatchItemImageDto;

  @IsString()
  @IsOptional()
  message?: string;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  linkDescription?: string;

  @IsDateString()
  @IsOptional()
  timeStart?: string;

  @IsBoolean()
  @IsOptional()
  useGlobal?: boolean;
}

export class AdCreatorGlobalConfigDto {
  @IsString()
  @IsOptional()
  pageId?: string;

  @IsString()
  message!: string;

  @IsString()
  title!: string;

  @IsString()
  linkDescription!: string;

  @IsDateString()
  @IsOptional()
  timeStart?: string;

  @IsObject()
  templateCampaign!: TemplateCampaign;

  @IsOptional()
  @IsObject()
  pageWelcomeMessage?: PageWelcomeMessage;

  @IsOptional()
  @IsBoolean()
  enableRandomAge?: boolean;

  @IsOptional()
  @IsNumber()
  ageMinFrom?: number;

  @IsOptional()
  @IsNumber()
  ageMinTo?: number;

  @IsOptional()
  @IsNumber()
  ageMaxFrom?: number;

  @IsOptional()
  @IsNumber()
  ageMaxTo?: number;

  @IsOptional()
  @IsBoolean()
  enableRandomBudget?: boolean;

  @IsOptional()
  @IsNumber()
  budgetFrom?: number;

  @IsOptional()
  @IsNumber()
  budgetTo?: number;

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  genders?: (1 | 2)[];

  @IsOptional()
  @IsEnum(DevicePlatform)
  devicePlatform?: DevicePlatform;
}

export class CreateBatchDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BatchItemDto)
  items!: BatchItemDto[];

  @IsString()
  @Type(() => String)
  accountId!: string;

  @IsString()
  providerAccountId!: string;

  @IsString()
  @Type(() => String)
  adChannelId!: string;

  @IsString()
  providerAdChannelId!: string;

  @ValidateNested()
  @Type(() => AdCreatorGlobalConfigDto)
  globalConfig: AdCreatorGlobalConfigDto;
}
