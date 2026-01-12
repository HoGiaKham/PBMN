import {
  IsOptional,
  IsNumber,
  IsPositive,
  Min,
  IsString,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdateProductAccessoryDto {
  /**
   * Số lượng sản phẩm đi kèm
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  quantity?: number;

  /**
   * Thứ tự hiển thị
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  displayOrder?: number;

  /**
   * Ghi chú
   */
  @IsOptional()
  @IsString()
  note?: string;
}
