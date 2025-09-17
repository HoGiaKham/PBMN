import { Type } from "class-transformer";
import {
  IsArray,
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

  @IsObject()
  templateCampaign!: TemplateCampaign;

  @IsObject()
  @IsOptional()
  pageWelcomeMessage?: PageWelcomeMessage;
}
