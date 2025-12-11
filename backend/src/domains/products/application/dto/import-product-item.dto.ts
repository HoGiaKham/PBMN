import { IsString, IsNumber, IsPositive, Min } from "class-validator";
import { Type } from "class-transformer";

/**
 * DTO cho một sản phẩm trong đơn nhập hàng
 */
export class ImportProductItemDto {
  @IsString()
  productId: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  @Min(1)
  quantity: number; // Số lượng nhập vào
}

