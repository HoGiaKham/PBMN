import { IsArray, ValidateNested, IsOptional, IsString } from "class-validator";
import { Type } from "class-transformer";
import { ImportProductItemDto } from "./import-product-item.dto";

/**
 * DTO cho đơn nhập hàng
 */
export class ImportProductsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportProductItemDto)
  items: ImportProductItemDto[];

  @IsOptional()
  @IsString()
  note?: string; // Ghi chú cho đơn nhập hàng
}

