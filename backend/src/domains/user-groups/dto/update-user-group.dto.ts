import {
  IsString,
  IsOptional,
  IsObject,
  IsBoolean,
  IsEnum,
  Length,
} from "class-validator";
import { Type } from "class-transformer";
import { UserGroupType } from "src/shared/enums/user-group.enums";

export class UpdateUserGroupDto {
  @IsOptional()
  @IsString()
  @Length(1, 255)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(UserGroupType)
  type?: UserGroupType;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  config?: Record<string, any>;
}

