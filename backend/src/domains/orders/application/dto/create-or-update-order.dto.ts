import { Type, Transform } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
  Min,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import {
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  ShippingMethod,
  ShippingProvider,
} from "src/shared/enums/order.enums";
import {
  CreateOrderItemDto,
  CreateOrderShipmentItemDto,
  ShippingAddressDto,
} from "./create-order.dto";

export class CreateOrUpdateOrderDto {
  @IsString()
  @IsOptional()
  @IsUUID7()
  orderId?: string; // Nếu có thì update, không có thì create

  // Source information
  @IsEnum(OrderType)
  @IsOptional()
  orderType?: OrderType;

  @IsString()
  @IsOptional()
  conversationId?: string;

  @IsString()
  @IsOptional()
  sourcePlatformId?: string;

  @IsString()
  @IsOptional()
  taskId?: string;

  // Customer information
  @IsString()
  @IsOptional()
  customerId?: string;

  @IsString()
  @IsOptional()
  customerName?: string;

  @IsString()
  @IsOptional()
  customerPhone?: string;

  @IsString()
  @IsOptional()
  customerEmail?: string;

  @IsString()
  @IsOptional()
  customerTaxCode?: string; // Mã số thuế của khách hàng

  @IsBoolean()
  @IsOptional()
  disableGenerateInvoice?: boolean; // Vô hiệu hóa tự động tạo hóa đơn (false = luôn tự tạo, true = không tự tạo)

  @IsString()
  @IsOptional()
  providerId?: string;

  @IsString()
  @IsOptional()
  channelId?: string;

  /**
   * ID của user được gán đơn hàng (assigned user)
   */
  @IsString()
  @IsOptional()
  @IsUUID7()
  assignedUserId?: string;

  // Shipping address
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

  // Payment
  @IsEnum(PaymentStatus)
  @IsOptional()
  paymentStatus?: PaymentStatus;

  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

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
  paidAmount?: number; // Số tiền đã thanh toán

  // Shipping
  @IsObject()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  @IsOptional()
  shippingAddress?: ShippingAddressDto;

  // Notes
  @IsString()
  @IsOptional()
  customerNote?: string;

  // Internal notes (array of note objects - only used when creating new order)
  @IsArray()
  @IsOptional()
  internalNotes?: Array<{
    content: string;
    createdAt: string;
    createdBy: string;
    fullName?: string;
    username?: string;
  }>;

  // Order status (for update)
  @IsEnum(OrderStatus)
  @IsOptional()
  orderStatus?: OrderStatus;

  @IsString()
  @IsOptional()
  cancelReason?: string;

  // Order Shipment (Optional - chỉ tạo nếu có các field này)
  @IsEnum(ShippingProvider)
  @IsOptional()
  shippingProvider?: ShippingProvider;

  @IsEnum(ShippingMethod)
  @IsOptional()
  shippingMethod?: ShippingMethod;

  @IsString()
  @IsOptional()
  configId?: string;

  @IsString()
  @IsOptional()
  shopId?: string;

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
  codAmount?: number; // Số tiền thu hộ COD

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderShipmentItemDto)
  @IsOptional()
  shipmentItems?: CreateOrderShipmentItemDto[];

  @IsString()
  @IsOptional()
  providerProvinceId?: string;

  @IsString()
  @IsOptional()
  providerDistrictId?: string;

  @IsString()
  @IsOptional()
  providerWardId?: string;

  @IsString()
  @IsOptional()
  pickName?: string;

  @IsString()
  @IsOptional()
  pickPhone?: string;

  @IsString()
  @IsOptional()
  pickAddress?: string;

  @IsString()
  @IsOptional()
  pickProvinceId?: string;

  @IsString()
  @IsOptional()
  pickDistrictId?: string;

  @IsString()
  @IsOptional()
  pickWardId?: string;

  @IsString()
  @IsOptional()
  pickProviderProvinceId?: string;

  @IsString()
  @IsOptional()
  pickProviderDistrictId?: string;

  @IsString()
  @IsOptional()
  pickProviderWardId?: string;

  @IsOptional()
  @IsBoolean()
  isSendProvider?: boolean; // Flag để gửi shipment sang provider ngay

  @IsOptional()
  @IsBoolean()
  isUrgent?: boolean; // Đánh dấu đơn hàng cần xử lý gấp
}
