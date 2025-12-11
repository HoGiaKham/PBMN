import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
  ArrayMinSize,
} from "class-validator";
import { Type } from "class-transformer";
import { CalculateFeeItemDto } from "./calculate-shipping-fee.dto";

/**
 * DTO để tính phí vận chuyển tự động từ nhiều configs
 * Sử dụng mapping để lấy địa chỉ đúng cho từng provider
 */
export class CalculateMultipleShippingFeeDto {
  // ============ DANH SÁCH CONFIGS ============
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  configIds: string[]; // Danh sách integration config IDs (uuidv7)

  // ============ ĐỊA CHỈ ĐÍCH (TO) - Internal IDs ============
  @IsString()
  provinceId: string; // ID tỉnh/thành phố trong hệ thống (uuidv7)

  @IsString()
  districtId: string; // ID quận/huyện trong hệ thống (uuidv7)

  @IsString()
  wardId: string; // ID phường/xã trong hệ thống (uuidv7)

  // ============ THÔNG TIN ĐƠN HÀNG ============
  @IsNumber()
  @Min(0)
  weight: number; // Tổng weight (gram) - nếu không có items

  @IsNumber()
  @Min(0)
  @IsOptional()
  length?: number; // cm

  @IsNumber()
  @Min(0)
  @IsOptional()
  width?: number; // cm

  @IsNumber()
  @Min(0)
  @IsOptional()
  height?: number; // cm

  // Items (nếu có items thì sẽ tính weight từ items)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CalculateFeeItemDto)
  @IsOptional()
  items?: CalculateFeeItemDto[];

  // ============ THÔNG TIN DỊCH VỤ (Optional) ============
  @IsNumber()
  @IsOptional()
  serviceId?: number; // GHN service ID

  @IsNumber()
  @IsOptional()
  serviceTypeId?: number | null; // GHN service type ID

  @IsNumber()
  @Min(0)
  @IsOptional()
  insuranceValue?: number; // Giá trị bảo hiểm

  @IsNumber()
  @Min(0)
  @IsOptional()
  codFailedAmount?: number; // Phí thu hộ thất bại

  @IsString()
  @IsOptional()
  coupon?: string | null; // Mã giảm giá
}
