import { IsString, IsUUID, MinLength, IsOptional } from "class-validator";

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
  @IsUUID()
  provinceId?: string;
}

