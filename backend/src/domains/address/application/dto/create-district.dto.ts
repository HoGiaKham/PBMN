import { IsString, MinLength } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class CreateDistrictDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @MinLength(1)
  code: string;

  @IsUUID7()
  provinceId: string;
}

