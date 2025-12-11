import {
  IsString,
  IsObject,
  IsOptional,
  IsBoolean,
  IsNumber,
  MinLength,
} from "class-validator";

export class UpdateIntegrationConfigDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsNumber()
  priority?: number;
}
