import { IsOptional, IsString, IsUrl } from "class-validator";

export class FacebookCallToActionValueDto {
  @IsOptional()
  @IsString()
  @IsUrl()
  link?: string;

  @IsOptional()
  @IsString()
  @IsUrl()
  app_link?: string;

  @IsOptional()
  @IsString()
  link_caption?: string;

  @IsOptional()
  @IsString()
  link_description?: string;

  @IsOptional()
  @IsString()
  app_destination?: string;
}
