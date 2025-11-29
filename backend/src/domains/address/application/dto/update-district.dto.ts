import { IsOptional, IsString, MinLength } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class UpdateDistrictDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  code?: string;

  @IsOptional()
  @IsUUID7()
  provinceId?: string;
}

