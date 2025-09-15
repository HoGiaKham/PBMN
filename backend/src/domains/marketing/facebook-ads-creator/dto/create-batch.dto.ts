import { Type } from "class-transformer";
import {
  IsArray,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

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
  @IsOptional()
  media?: BatchItemMediaDto;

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
  @IsOptional()
  templateCampaign?: Record<string, any>;

  @IsObject()
  @IsOptional()
  pageWelcomeMessage?: Record<string, any>;
}
