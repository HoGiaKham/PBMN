import { Type } from "class-transformer";
import { IsOptional, IsString, ValidateNested, IsUrl } from "class-validator";
import { FacebookCallToActionDto } from "./facebook-call-to-action.dto";

export class FacebookVideoDataDto {
  @IsOptional()
  @IsString()
  video_id?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  link_description?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookCallToActionDto)
  call_to_action?: FacebookCallToActionDto;

  @IsOptional()
  @IsUrl()
  image_url?: string;

  @IsOptional()
  @IsString()
  image_hash?: string;

  @IsOptional()
  @IsString()
  page_welcome_message?: string;
}
