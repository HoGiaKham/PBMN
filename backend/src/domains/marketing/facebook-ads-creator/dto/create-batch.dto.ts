import { Type } from "class-transformer";
import {
  IsArray,
  IsDate,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { PageWelcomeMessage } from "../../facebok-page-welcome-messages/entities/facebook-page-welcome-message.entity";
import { TemplateCampaign } from "../../template-campaigns/entities/template-campaign.entity";

export class BatchItemMediaDto {
  @IsString()
  url!: string;

  @IsString()
  sessionId!: string;

  @IsNumber()
  size!: number;
}

export class BatchItemDto {
  @ValidateNested()
  @Type(() => BatchItemMediaDto)
  media: BatchItemMediaDto;

  @ValidateNested()
  @Type(() => BatchItemMediaDto)
  @IsOptional()
  image?: BatchItemMediaDto;

  @IsString()
  @IsOptional()
  message?: string;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  linkDescription?: string;

  @IsString()
  @IsOptional()
  timeStart?: string;
}

export class AdCreatorGlobalConfigDto {
  @IsString()
  message!: string;

  @IsString()
  title!: string;

  @IsString()
  linkDescription!: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  timeStart?: Date;

  @IsObject()
  templateCampaign: TemplateCampaign;

  @IsOptional()
  @IsObject()
  pageWelcomeMessage?: PageWelcomeMessage;
}

export class CreateBatchDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BatchItemDto)
  items!: BatchItemDto[];

  @IsNumber()
  accountId!: number;

  @IsString()
  providerAccountId!: string;

  @IsNumber()
  adChannelId!: number;

  @IsString()
  providerAdChannelId!: string;

  @ValidateNested()
  @Type(() => AdCreatorGlobalConfigDto)
  globalConfig: AdCreatorGlobalConfigDto;
}
