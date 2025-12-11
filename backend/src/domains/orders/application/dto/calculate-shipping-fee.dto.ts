import {
  IsEnum,
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { ShippingProvider } from "src/shared/enums/order.enums";

/**
 * DTO cho item trong calculate fee
 */
export class CalculateFeeItemDto {
  @IsString()
  name: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  weight?: number; // gram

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
}

/**
 * DTO để tính phí vận chuyển
 * Hỗ trợ cả internal address IDs và provider IDs trực tiếp
 * Có thể mở rộng cho các provider khác
 */
export class CalculateShippingFeeDto {
  @IsEnum(ShippingProvider)
  provider: ShippingProvider;

  @IsString()
  @IsOptional()
  configId?: string; // Integration config ID

  // ============ ĐỊA CHỈ NGUỒN (FROM) ============
  // providerAddressId từ address-mapping
  @IsString()
  @IsOptional()
  fromProvinceId?: string;

  @IsString()
  @IsOptional()
  fromDistrictId?: string;

  @IsString()
  @IsOptional()
  fromWardId?: string;

  // Provider IDs cụ thể (nếu cần override)
  @IsNumber()
  @IsOptional()
  fromDistrictIdGHN?: number;

  @IsString()
  @IsOptional()
  fromWardCode?: string;

  // ============ ĐỊA CHỈ ĐÍCH (TO) ============
  // providerAddressId từ address-mapping
  @IsString()
  @IsOptional()
  toProvinceId?: string;

  @IsString()
  @IsOptional()
  toDistrictId?: string;

  @IsString()
  @IsOptional()
  toWardId?: string;

  // Provider IDs cụ thể (nếu cần override)
  @IsNumber()
  @IsOptional()
  toDistrictIdGHN?: number;

  @IsString()
  @IsOptional()
  toWardCode?: string;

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

  // ============ THÔNG TIN DỊCH VỤ ============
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

  // ============ ORDER ID ============
  @IsString()
  orderId: string; // Order ID - bắt buộc
}
