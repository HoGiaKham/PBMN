import {
  IsString,
  IsNumber,
  IsPositive,
  Min,
  IsArray,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

/**
 * DTO cho một sản phẩm cần trừ số lượng
 */
export class DeductProductQuantityItemDto {
  @IsString()
  productId: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  @Min(1)
  quantity: number; // Số lượng cần trừ
}

/**
 * DTO cho transaction trừ số lượng của nhiều sản phẩm
 */
export class DeductProductsQuantityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DeductProductQuantityItemDto)
  items: DeductProductQuantityItemDto[];
}
