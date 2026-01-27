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
  discount?: number; // Giảm giá trên từng sản phẩm

  @IsString()
  @IsOptional()
  imageUrl?: string;

  @IsString()
  @IsOptional()
  sku?: string;

  @IsString()
  @IsOptional()
  productId?: string;

  @IsString()
  @IsOptional()
  variantId?: string; // ID variant sản phẩm (nếu có)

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
  // ============ SOURCE INFORMATION ============
  /**
   * Loại đơn hàng (FACEBOOK, ZALO, TELESALE, etc.)
   */
  @IsEnum(OrderType)
  @IsOptional()
  orderType?: OrderType;

  /**
   * ID cuộc trò chuyện (conversation ID) - liên kết với conversation
   */
  @IsString()
  @IsOptional()
  conversationId?: string;

  /**
   * ID nền tảng nguồn (PSID, Zalo ID, etc.)
   */
  @IsString()
  @IsOptional()
  sourcePlatformId?: string;

  /**
   * ID task telesales - nếu order được tạo từ task
   */
  @IsString()
  @IsOptional()
  taskId?: string;

  // ============ CUSTOMER INFORMATION ============
  /**
   * ID khách hàng (UUID) - nếu customer đã tồn tại trong hệ thống
   */
  @IsString()
  @IsOptional()
  customerId?: string;

  /**
   * Tên khách hàng - nếu tạo customer mới
   */
  @IsString()
  @IsOptional()
  customerName?: string;

  /**
   * Số điện thoại khách hàng
   */
  @IsString()
  @IsOptional()
  customerPhone?: string;

  /**
   * Email khách hàng
   */
  @IsString()
  @IsOptional()
  customerEmail?: string;

  /**
   * Mã số thuế của khách hàng
   */
  @IsString()
  @IsOptional()
  customerTaxCode?: string;

  /**
   * Vô hiệu hóa tự động tạo hóa đơn
   * false (mặc định): Luôn tự động tạo hóa đơn
   * true: Không tự động tạo hóa đơn
   */
  @IsBoolean()
  @IsOptional()
  disableGenerateInvoice?: boolean;

  // ============ CUSTOMER METADATA ============
  /**
   * Provider ID - để tracking nguồn gốc (thay thế pageId)
   */
  @IsString()
  @IsOptional()
  providerId?: string;

  /**
   * Channel ID - kênh tạo đơn hàng
   */
  @IsString()
  @IsOptional()
  channelId?: string;

  // ============ ORDER ITEMS ============
  /**
   * Danh sách sản phẩm trong đơn hàng
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  // ============ PRICING ============
  /**
   * Số tiền giảm giá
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
  @IsOptional()
  discount?: number;

  /**
   * Phí vận chuyển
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
  @IsOptional()
  shippingFee?: number;

  /**
   * Thuế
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
  @IsOptional()
  tax?: number;

  // ============ PAYMENT ============
  /**
   * Trạng thái thanh toán
   */
  @IsEnum(PaymentStatus)
  @IsOptional()
  paymentStatus?: PaymentStatus;

  /**
   * Phương thức thanh toán (COD, BANK_TRANSFER, etc.)
   */
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  // ============ SHIPPING ADDRESS ============
  /**
   * Địa chỉ chi tiết giao hàng
   */
  @IsString()
  @IsOptional()
  shippingAddressLine?: string;

  /**
   * ID tỉnh/thành phố (UUID nội bộ)
   */
  @IsUUID7()
  @IsOptional()
  shippingProvinceId?: string;

  /**
   * ID quận/huyện (UUID nội bộ)
   */
  @IsUUID7()
  @IsOptional()
  shippingDistrictId?: string;

  /**
   * ID phường/xã (UUID nội bộ)
   */
  @IsUUID7()
  @IsOptional()
  shippingWardId?: string;

  /**
   * Quốc gia
   */
  @IsString()
  @IsOptional()
  shippingCountry?: string;

  /**
   * Tên người/địa điểm lấy hàng
   */
  @IsString()
  @IsOptional()
  pickName?: string;

  /**
   * Số điện thoại liên hệ lấy hàng
   */
  @IsString()
  @IsOptional()
  pickPhone?: string;

  /**
   * Địa chỉ lấy hàng - địa chỉ đầy đủ của kho/shop lấy hàng
   */
  @IsString()
  @IsOptional()
  pickAddress?: string;

  /**
   * Tên thành phố lấy hàng - tên thành phố của kho/shop lấy hàng
   */
  @IsString()
  @IsOptional()
  pickProvince?: string;

  /**
   * Tên quận/huyện lấy hàng - tên quận/huyện của kho/shop lấy hàng
   */
  @IsString()
  @IsOptional()
  pickDistrict?: string;

  /**
   * Tên phường/xã lấy hàng - tên phường/xã của kho/shop lấy hàng
   */
  @IsString()
  @IsOptional()
  pickWard?: string;

  /**
   * ID tỉnh/thành phố lấy hàng (UUID nội bộ)
   */
  @IsUUID7()
  @IsOptional()
  pickProvinceId?: string;

  /**
   * ID quận/huyện lấy hàng (UUID nội bộ)
   */
  @IsUUID7()
  @IsOptional()
  pickDistrictId?: string;

  /**
   * ID phường/xã lấy hàng (UUID nội bộ)
   */
  @IsUUID7()
  @IsOptional()
  pickWardId?: string;

  /**
   * Provider province ID lấy hàng - ID tỉnh/thành phố từ nhà vận chuyển (từ address mapping)
   */
  @IsString()
  @IsOptional()
  pickProviderProvinceId?: string;

  /**
   * Provider district ID lấy hàng - ID quận/huyện từ nhà vận chuyển (từ address mapping)
   */
  @IsString()
  @IsOptional()
  pickProviderDistrictId?: string;

  /**
   * Provider ward ID lấy hàng - ID phường/xã từ nhà vận chuyển (từ address mapping)
   */
  @IsString()
  @IsOptional()
  pickProviderWardId?: string;

  // ============ SHIPPING (LEGACY) ============
  /**
   * Địa chỉ giao hàng (legacy format) - dùng cho tương thích ngược
   */
  @IsObject()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  @IsOptional()
  shippingAddress?: ShippingAddressDto;

  // ============ NOTES ============
  /**
   * Ghi chú khách hàng
   */
  @IsString()
  @IsOptional()
  customerNote?: string;

  // ============ ORDER SHIPMENT (Optional - chỉ tạo nếu có các field này) ============
  /**
   * Nhà vận chuyển (GHN, GHTK, VIETTEL_POST, etc.)
   * Nếu có field này, sẽ tạo order-shipment cùng lúc với order
   */
  @IsEnum(ShippingProvider)
  @IsOptional()
  shippingProvider?: ShippingProvider;

  /**
   * Phương thức vận chuyển (STANDARD, EXPRESS, etc.)
   */
  @IsEnum(ShippingMethod)
  @IsOptional()
  shippingMethod?: ShippingMethod;

  /**
   * ID cấu hình tích hợp - để lấy token và config từ database
   */
  @IsString()
  @IsOptional()
  configId?: string;

  /**
   * Shop ID - ID shop/kho của nhà vận chuyển (GHN shop ID, GHTK shop ID, etc.)
   */
  @IsString()
  @IsOptional()
  shopId?: string;

  /**
   * Service type ID - loại dịch vụ vận chuyển (GHN service type, GHTK service type, etc.)
   */

  /**
   * Danh sách kiện hàng trong vận đơn
   * Mỗi item có thể chứa nhiều order items hoặc được chia tách từ order items
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderShipmentItemDto)
  @IsOptional()
  shipmentItems?: CreateOrderShipmentItemDto[];

  /**
   * Provider province ID - ID tỉnh/thành phố từ nhà vận chuyển (từ address mapping)
   * Được mapping từ internal IDs sang provider IDs ở client side
   */
  @IsString()
  @IsOptional()
  providerProvinceId?: string;

  /**
   * Provider district ID - ID quận/huyện từ nhà vận chuyển (từ address mapping)
   */
  @IsString()
  @IsOptional()
  providerDistrictId?: string;

  /**
   * Provider ward ID - ID phường/xã từ nhà vận chuyển (từ address mapping)
   */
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
   * Tên sản phẩm trong kiện hàng (sẽ được combine với subtitle từ order item)
   */
  @IsString()
  @IsNotEmpty()
  title: string;

  /**
   * Subtitle (variant name) - sẽ được map từ order item nếu có orderItemId
   */
  @IsString()
  @IsOptional()
  subtitle?: string;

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
   * Variant ID (nếu có)
   */
  @IsString()
  @IsOptional()
  variantId?: string;

  /**
   * Order Item ID (link đến order item gốc nếu có)
   * Nullable vì shipment item có thể độc lập
   */
  @IsString()
  @IsOptional()
  orderItemId?: string;
}
