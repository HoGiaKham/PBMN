import {
	IsEnum,
	IsString,
	IsNumber,
	IsOptional,
	IsUUID,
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
 * Hỗ trợ cả internal address IDs (UUID) và GHN IDs trực tiếp
 * Có thể mở rộng cho các provider khác
 */
export class CalculateShippingFeeDto {
	@IsEnum(ShippingProvider)
	provider: ShippingProvider;

	@IsString()
	@IsUUID()
	@IsOptional()
	configId?: string; // Integration config ID (uuidv7)

	// ============ ĐỊA CHỈ NGUỒN (FROM) ============
	// Option 1: Sử dụng internal address IDs (UUID) - cần map sang GHN IDs
	@IsUUID()
	@IsOptional()
	fromProvinceId?: string;

	@IsUUID()
	@IsOptional()
	fromDistrictId?: string; // Internal UUID

	@IsUUID()
	@IsOptional()
	fromWardId?: string; // Internal UUID

	// Option 2: Sử dụng GHN IDs trực tiếp (nếu đã có)
	@IsNumber()
	@IsOptional()
	fromDistrictIdGHN?: number; // GHN district ID

	@IsString()
	@IsOptional()
	fromWardCode?: string; // GHN ward code

	// ============ ĐỊA CHỈ ĐÍCH (TO) ============
	// Option 1: Sử dụng internal address IDs (UUID) - cần map sang GHN IDs
	@IsUUID()
	@IsOptional()
	toProvinceId?: string;

	@IsUUID()
	@IsOptional()
	toDistrictId?: string; // Internal UUID

	@IsUUID()
	@IsOptional()
	toWardId?: string; // Internal UUID

	// Option 2: Sử dụng GHN IDs trực tiếp (nếu đã có)
	@IsNumber()
	@IsOptional()
	toDistrictIdGHN?: number; // GHN district ID

	@IsString()
	@IsOptional()
	toWardCode?: string; // GHN ward code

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
	@IsUUID()
	orderId: string; // Order ID - bắt buộc
}

