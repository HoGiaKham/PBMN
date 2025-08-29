import { Type } from "class-transformer";
import { IsOptional, IsString, ValidateNested } from "class-validator";
import { FacebookVideoDataDto } from "./facebook-video-data.dto";
import { FacebookLinkDataDto } from "./facebook-link-data.dto";

export class FacebookObjectStorySpecDto {
  @IsOptional()
  @IsString()
  page_id?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookVideoDataDto)
  video_data?: FacebookVideoDataDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookLinkDataDto)
  link_data?: FacebookLinkDataDto;
}
