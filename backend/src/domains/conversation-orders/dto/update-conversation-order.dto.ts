import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

/**
 * DTO cập nhật đơn hàng
 */
export class UpdateConversationOrderDto {
  // Thông tin khách hàng
  @IsOptional()
  @IsString()
  @MaxLength(255)
  customerName?: string;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  // Thông tin đơn hàng
  @IsOptional()
  @IsEnum(["pending", "confirmed", "processing", "shipping", "delivered", "cancelled", "returned"])
  orderStatus?: string;

  @IsOptional()
  @IsEnum(["facebook", "zalo", "website", "phone", "other"])
  orderSource?: string;

  @IsOptional()
  @IsString()
  sourceId?: string;

  // Thông tin thanh toán
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shippingFee?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  paidAmount?: number;

  @IsOptional()
  @IsEnum(["unpaid", "partial", "paid", "refunded"])
  paymentStatus?: string;

  @IsOptional()
  @IsEnum(["cod", "bank_transfer", "momo", "zalopay", "credit_card", "other"])
  paymentMethod?: string;

  // Thông tin giao hàng
  @IsOptional()
  @IsEnum(["standard", "express", "same_day", "self_pickup"])
  shippingMethod?: string;

  @IsOptional()
  @IsString()
  estimatedDeliveryDate?: string;

  @IsOptional()
  @IsString()
  actualDeliveryDate?: string;

  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  shippingProvider?: string;

  // Thông tin bổ sung
  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  customerNote?: string;

  @IsOptional()
  @IsString()
  cancelReason?: string;
}

