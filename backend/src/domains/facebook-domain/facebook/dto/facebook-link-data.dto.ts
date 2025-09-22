import { Type } from "class-transformer";
import { IsOptional, IsString, ValidateNested, IsUrl } from "class-validator";
import { FacebookCallToActionDto } from "./facebook-call-to-action.dto";

export class FacebookLinkDataDto {
  @IsOptional()
  @IsUrl()
  link?: string;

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
  name?: string; // headline

  @IsOptional()
  @IsString()
  caption?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
