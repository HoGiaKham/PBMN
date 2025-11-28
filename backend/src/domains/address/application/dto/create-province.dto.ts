import { IsString, MinLength, IsOptional } from "class-validator";

export class CreateProvinceDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsString()
  @MinLength(1)
  code: string;
}

