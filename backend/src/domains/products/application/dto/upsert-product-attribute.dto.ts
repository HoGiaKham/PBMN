import { Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested
} from "class-validator";

export class UpsertProductAttributeDto {
  @IsOptional()
  @IsString()
  productId: string;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeDto)
  attributes: ProductAttributeDto[];
}

export class ProductAttributeDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @IsArray()
  @ArrayNotEmpty()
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