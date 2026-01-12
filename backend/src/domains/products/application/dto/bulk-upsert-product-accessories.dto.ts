import {
  IsString,
  IsArray,
  ValidateNested,
  IsUUID,
  IsOptional,
  IsNumber,
  IsPositive,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class ProductAccessoryItemDto {
  /**
   * ID của sản phẩm đi kèm
   */
  @IsString()
  @IsUUID()
  accessoryProductId: string;

  /**
   * ID của variant đi kèm (optional, nếu sản phẩm đi kèm là variant)
   */
  @IsOptional()
  @IsString()
  @IsUUID()
  accessoryVariantId?: string;

  /**
   * Số lượng sản phẩm đi kèm (mặc định: 1)
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  quantity?: number;

  /**
   * Thứ tự hiển thị (mặc định: 0)
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  displayOrder?: number;

  /**
   * Ghi chú (optional)
   */
  @IsOptional()
  @IsString()
  note?: string;
}

export class BulkUpsertProductAccessoriesDto {
  /**
   * ID của sản phẩm chính
   */
  @IsString()
  @IsUUID()
  mainProductId: string;

  /**
   * ID của variant của sản phẩm chính (optional)
   * Nếu có, accessories sẽ chỉ áp dụng cho variant này
   */
  @IsOptional()
  @IsString()
  @IsUUID()
  mainVariantId?: string;

  /**
   * Danh sách sản phẩm đi kèm
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductAccessoryItemDto)
  accessories: ProductAccessoryItemDto[];
}
