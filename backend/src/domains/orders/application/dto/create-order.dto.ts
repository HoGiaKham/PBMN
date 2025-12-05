import { Type, Transform } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
  Min,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import {
  OrderType,
  PaymentMethod,
  PaymentStatus,
  ShippingMethod,
  ShippingProvider,
} from "src/shared/enums/order.enums";

export class CreateOrderItemDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  subtitle?: string;

  @IsNumber()
  @Type(() => Number)
  quantity: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return parseFloat(value);
    }
    return value;
  })
  @Type(() => Number)
  price: number;

  @IsString()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  sku?: string;

  @IsString()
  @IsOptional()
  productId?: string;

  @IsBoolean()
  @IsOptional()
  isGift?: boolean; // Hàng tặng kèm - không tính vào tổng đơn hàng

  @IsNumber()
  @IsOptional()
  weight?: number;

  @IsNumber()
  @IsOptional()
  length?: number;

  @IsNumber()
  @IsOptional()
  width?: number;

  @IsNumber()
  @IsOptional()
  height?: number;
}

export class ShippingAddressDto {
  @IsString()
  @IsOptional()
  address?: string;

  @IsUUID7()
  @IsOptional()
  districtId?: string;

  @IsUUID7()
  @IsOptional()
  wardId?: string;

  @IsUUID7()
  @IsOptional()
  provinceId?: string;

  @IsString()
  @IsOptional()
  country?: string;
}

export class CreateOrderDto {
  // Source information
  @IsEnum(OrderType)
  @IsOptional()
  orderType?: OrderType;

  @IsString()
  @IsOptional()
  conversationId?: string;

  @IsString()
  @IsOptional()
  sourcePlatformId?: string; // PSID, Zalo ID, etc.


  @IsString()
  @IsOptional()
  taskId?: string; // Telesales task ID - nếu order được tạo từ task

  // Customer information
  @IsString()
  @IsOptional()
  customerId?: string; // UUID - Nếu customer đã tồn tại

  @IsString()
  @IsOptional()
  customerName?: string; // Nếu tạo customer mới

  @IsString()
  @IsOptional()
  customerPhone?: string;

  @IsString()
  @IsOptional()
  customerEmail?: string;

  // Customer metadata (để tracking nguồn gốc)
  @IsString()
  @IsOptional()
  providerId?: string; // Provider ID (thay thế pageId)

  @IsString()
  @IsOptional()
  channelId?: string;

  // Shipping address (structured)
  @IsString()
  @IsOptional()
  shippingAddressLine?: string;

  @IsUUID7()
  @IsOptional()
  shippingProvinceId?: string;

  @IsUUID7()
  @IsOptional()
  shippingDistrictId?: string;

  @IsUUID7()
  @IsOptional()
  shippingWardId?: string;

  @IsString()
  @IsOptional()
  shippingCountry?: string;

  // Order items
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  // Pricing
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return parseFloat(value);
    }
    return value;
  })
  @Type(() => Number)
  @IsOptional()
  discount?: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return parseFloat(value);
    }
    return value;
  })
  @Type(() => Number)
  @IsOptional()
  shippingFee?: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return parseFloat(value);
    }
    return value;
  })
  @Type(() => Number)
  @IsOptional()
  tax?: number;

  @IsBoolean()
  @IsOptional()
  freeShipping?: boolean; // Frontend flag

  // Payment
  @IsEnum(PaymentStatus)
  @IsOptional()
  paymentStatus?: PaymentStatus;

  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  // Shipping
  @IsObject()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  @IsOptional()
  shippingAddress?: ShippingAddressDto;

  // Notes
  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  customerNote?: string;

  // ============ ORDER SHIPMENT (Optional - chỉ tạo nếu có các field này) ============
  /**
   * Shipping provider (GHN, GHTK, etc.)
   * Nếu có field này, sẽ tạo order-shipment cùng lúc với order
   */
  @IsEnum(ShippingProvider)
  @IsOptional()
  shippingProvider?: ShippingProvider;

  /**
   * Shipping method (STANDARD, EXPRESS, etc.)
   */
  @IsEnum(ShippingMethod)
  @IsOptional()
  shippingMethod?: ShippingMethod;

  /**
   * Integration config ID (để lấy token và config)
   */
  @IsString()
  @IsOptional()
  configId?: string;

  /**
   * Shop ID (GHN shop ID, GHTK shop ID, etc.)
   */
  @IsString()
  @IsOptional()
  shopId?: string;

  /**
   * Service type ID (GHN service type, GHTK service type, etc.)
   */
  @IsNumber()
  @IsOptional()
  serviceTypeId?: number;

  /**
   * Shipment items - các kiện hàng trong vận đơn
   * Mỗi item có thể chứa nhiều order items hoặc được chia tách từ order items
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderShipmentItemDto)
  @IsOptional()
  shipmentItems?: CreateOrderShipmentItemDto[];

  /**
   * Provider address IDs (từ address mapping)
   * Được mapping từ internal IDs sang provider IDs ở client side
   */
  @IsString()
  @IsOptional()
  providerProvinceId?: string;

  @IsString()
  @IsOptional()
  providerDistrictId?: string;

  @IsString()
  @IsOptional()
  providerWardId?: string;
}

/**
 * DTO cho Order Shipment Item
 * Đại diện cho một kiện hàng trong vận đơn
 */
export class CreateOrderShipmentItemDto {
  /**
   * Tên sản phẩm trong kiện hàng
   */
  @IsString()
  @IsNotEmpty()
  title: string;

  /**
   * Số lượng trong kiện hàng này
   */
  @IsNumber()
  quantity: number;

  /**
   * Đơn giá (có thể khác với order item nếu có điều chỉnh)
   */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return parseFloat(value);
    }
    return value;
  })
  @Type(() => Number)
  price: number;

  /**
   * Khối lượng (gram)
   */
  @IsNumber()
  @IsOptional()
  weight?: number;

  /**
   * Chiều dài (cm)
   */
  @IsNumber()
  @IsOptional()
  length?: number;

  /**
   * Chiều rộng (cm)
   */
  @IsNumber()
  @IsOptional()
  width?: number;

  /**
   * Chiều cao (cm)
   */
  @IsNumber()
  @IsOptional()
  height?: number;

  /**
   * SKU sản phẩm
   */
  @IsString()
  @IsOptional()
  sku?: string;

  /**
   * Product ID (nếu có)
   */
  @IsString()
  @IsOptional()
  productId?: string;

  /**
   * Order Item ID (link đến order item gốc nếu có)
   * Nullable vì shipment item có thể độc lập
   */
  @IsString()
  @IsOptional()
  orderItemId?: string;
}
