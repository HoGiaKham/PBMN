import { Type } from "class-transformer";
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested
} from "class-validator";

export class UpsertSingleAttributeDto {
  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeValueDto)
  values: ProductAttributeValueDto[];
}

class ProductAttributeValueDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  value: string;

  @IsOptional()
  @IsNumber()
  sortOrder?: number;
}

