import {
  IsEnum,
  IsString,
  IsObject,
  IsOptional,
  ValidateNested,
  IsArray,
  IsNumber,
  IsBoolean,
  ArrayMinSize,
} from "class-validator";
import { Type } from "class-transformer";
import { ShippingProvider, ShippingMethod } from "src/shared/enums/order.enums";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

class UpdateShipmentItemDto {
  @IsString()
  id: string; // ID sản phẩm trong đơn hàng

  @IsString()
  title: string; // Tên sản phẩm

  @IsNumber()
  quantity: number; // Số lượng

  @IsNumber()
  price: number; // Đơn giá

  @IsNumber()
  total: number; // Thành tiền (price * quantity)

  @IsNumber()
  weight: number; // Khối lượng (gram)

  @IsOptional()
  @IsNumber()
  length?: number; // Chiều dài (cm)

  @IsOptional()
  @IsNumber()
  width?: number; // Chiều rộng (cm)

  @IsOptional()
  @IsNumber()
  height?: number; // Chiều cao (cm)

  @IsOptional()
  @IsString()
  sku?: string; // Mã SKU
}

class CustomerDto {
  @IsString()
  name: string; // Tên người nhận

  @IsString()
  phone: string; // SĐT người nhận

  @IsString()
  address: string; // Địa chỉ chi tiết

  @IsString()
  provinceId: string; // internalId (UUID nội bộ)

  @IsString()
  districtId: string; // internalId (UUID nội bộ)

  @IsString()
  wardId: string; // internalId (UUID nội bộ)

  @IsOptional()
  @IsString()
  hamlet?: string; // Thôn/ấp/xóm

  @IsOptional()
  @IsString()
  providerProvinceId?: string; // providerAddressId từ address-mapping

  @IsOptional()
  @IsString()
  providerDistrictId?: string; // providerAddressId từ address-mapping

  @IsOptional()
  @IsString()
  providerWardId?: string; // providerAddressId từ address-mapping
}

class PickDto {
  @IsString()
  name: string; // Tên người/địa điểm lấy hàng

  @IsString()
  address: string; // Địa chỉ lấy hàng

  @IsString()
  province: string; // providerAddressId từ address-mapping

  @IsString()
  district: string; // providerAddressId từ address-mapping

  @IsString()
  ward: string; // providerAddressId từ address-mapping

  @IsString()
  phone: string; // SĐT liên hệ
}

export class UpdateShipmentDto {
  @IsString()
  @IsUUID7()
  shipmentId: string; // ID vận đơn cần update

  @IsString()
  orderId: string; // ID đơn hàng

  @IsEnum(ShippingProvider)
  provider: ShippingProvider; // Nhà vận chuyển (GHN, GHTK, VTP)

  @IsString()
  @IsUUID7()
  configId: string; // ID cấu hình tích hợp

  @IsOptional()
  @IsEnum(ShippingMethod)
  shippingMethod?: ShippingMethod; // Phương thức vận chuyển

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpdateShipmentItemDto)
  items: UpdateShipmentItemDto[]; // Danh sách sản phẩm (bao gồm ID để update)

  @IsObject()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer: CustomerDto; // Thông tin người nhận

  @IsObject()
  @ValidateNested()
  @Type(() => PickDto)
  pick: PickDto; // Thông tin lấy hàng

  @IsOptional()
  @IsNumber()
  codAmount?: number; // Số tiền thu hộ COD

  @IsOptional()
  @IsNumber()
  codFailedAmount?: number; // Số tiền thu khi giao thất bại

  @IsOptional()
  @IsBoolean()
  isFreeShip?: boolean; // Miễn phí vận chuyển

  @IsOptional()
  @IsString()
  transport?: string; // Loại vận chuyển (fly/road)

  @IsOptional()
  @IsString()
  pickOption?: string; // Tùy chọn lấy hàng

  @IsOptional()
  @IsString()
  pickDate?: string; // Ngày lấy hàng dự kiến (YYYY-MM-DD)

  @IsOptional()
  @IsString()
  note?: string; // Ghi chú đơn hàng

  @IsOptional()
  @IsObject()
  providerMetadata?: Record<string, any>; // Metadata riêng của từng provider (token, shopId, serviceTypeId, v.v.)
}
