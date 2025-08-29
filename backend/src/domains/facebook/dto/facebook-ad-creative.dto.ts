import { Type } from "class-transformer";
import { IsOptional, IsString, IsUrl, ValidateNested } from "class-validator";
import { FacebookObjectStorySpecDto } from "./facebook-object-story-spec.dto";

export class FacebookAdCreativeDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  object_story_id?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookObjectStorySpecDto)
  object_story_spec?: FacebookObjectStorySpecDto;

  @IsOptional()
  @IsUrl()
  thumbnail_url?: string;

  @IsOptional()
  @IsString()
  effective_status?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  url_tags?: string;
}
