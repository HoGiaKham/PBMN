import { Type } from "class-transformer";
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
  quantity: number;

  @IsNumber()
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
  @IsNumber()
  @IsOptional()
  discount?: number;

  @IsNumber()
  @IsOptional()
  shippingFee?: number;

  @IsNumber()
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

  @IsEnum(ShippingMethod)
  @IsOptional()
  shippingMethod?: ShippingMethod;

  @IsEnum(ShippingProvider)
  @IsOptional()
  shippingProvider?: ShippingProvider;

  // Notes
  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  customerNote?: string;
}
