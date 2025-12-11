import { IsArray, IsString } from "class-validator";

/**
 * DTO để kiểm tra số lượng tồn kho của nhiều sản phẩm
 */
export class CheckProductsStockDto {
  @IsArray()
  @IsString({ each: true })
  productIds: string[];
}

