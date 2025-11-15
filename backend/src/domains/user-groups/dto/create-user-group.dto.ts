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

export class CreateUserGroupDto {
  @IsString()
  @Length(1, 255)
  name: string; // Tên nhóm

  @IsOptional()
  @IsString()
  description?: string; // Mô tả nhóm

  @IsEnum(UserGroupType)
  type: UserGroupType; // Loại nhóm

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Trạng thái active

  @IsOptional()
  @IsObject()
  config?: Record<string, any>; // Cấu hình nhóm
}

