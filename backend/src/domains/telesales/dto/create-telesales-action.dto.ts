import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from "class-validator";

export class CreateTelesalesActionDto {
  @IsString()
  @Length(1, 100)
  code: string;

  @IsString()
  @Length(1, 255)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}


