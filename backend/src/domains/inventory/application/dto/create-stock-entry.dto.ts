import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested } from "class-validator";
import { StockEntryType } from "../../domain/enums/stock-entry-type.enum";

// DTO cho từng dòng sản phẩm
export class StockEntryItemDto {
  @IsNotEmpty()
  @IsString()
  productId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  price: number;
}

// DTO cho cả phiếu
export class CreateStockEntryDto {
  @IsNotEmpty()
  @IsString()
  warehouseId: string;

  @IsEnum(StockEntryType)
  type: StockEntryType;

  @IsOptional()
  @IsString()
  note?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StockEntryItemDto)
  items: StockEntryItemDto[];
}