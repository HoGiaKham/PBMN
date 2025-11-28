import { IsString, IsUUID, MinLength } from "class-validator";

export class CreateDistrictDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @MinLength(1)
  code: string;

  @IsUUID()
  provinceId: string;
}

