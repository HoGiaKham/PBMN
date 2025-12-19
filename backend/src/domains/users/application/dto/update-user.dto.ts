import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(4)
  password?: string;

  @ValidateIf((o) => o.password !== undefined)
  @IsString({ message: "Repeat password is required when password is set" })
  repeatPassword?: string;

  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID7({ each: true })
  roleIds?: string[];

  @IsOptional()
  importMetadata?: Record<string, any> | null;
}
