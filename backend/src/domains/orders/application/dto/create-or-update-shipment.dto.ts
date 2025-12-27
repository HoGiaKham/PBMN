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

class ShipmentItemDto {
  @IsString()
  @IsOptional()
  id?: string; // ID sản phẩm trong shipment (nếu update)

  @IsString()
  title: string;

  @IsString()
  @IsOptional()
  subtitle?: string; // Subtitle (variant name) - sẽ được map từ order item nếu có orderItemId

  @IsNumber()
  quantity: number;

  @IsNumber()
  price: number;

  @IsNumber()
  total: number;

  @IsNumber()
  weight: number;

  @IsOptional()
  @IsNumber()
  length?: number;

  @IsOptional()
  @IsNumber()
  width?: number;

  @IsOptional()
  @IsNumber()
  height?: number;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsOptional()
  @IsString()
  productId?: string;

  @IsOptional()
  @IsString()
  variantId?: string;
}

class CustomerDto {
  @IsString()
  name: string;

  @IsString()
  phone: string;

  @IsString()
  address: string;

  @IsString()
  provinceId: string;

  @IsString()
  districtId: string;

  @IsString()
  wardId: string;

  @IsOptional()
  @IsString()
  hamlet?: string;

  @IsOptional()
  @IsString()
  providerProvinceId?: string;

  @IsOptional()
  @IsString()
  providerDistrictId?: string;

  @IsOptional()
  @IsString()
  providerWardId?: string;
}

class PickDto {
  @IsString()
  name: string;

  @IsString()
  phone: string;

  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  provinceId?: string; // ID nội bộ (UUID)

  @IsOptional()
  @IsString()
  districtId?: string; // ID nội bộ (UUID)

  @IsOptional()
  @IsString()
  wardId?: string; // ID nội bộ (UUID)

  @IsOptional()
  @IsString()
  providerProvinceId?: string; // Provider province ID

  @IsOptional()
  @IsString()
  providerDistrictId?: string; // Provider district ID

  @IsOptional()
  @IsString()
  providerWardId?: string; // Provider ward ID
}

export class CreateOrUpdateShipmentDto {
  @IsString()
  @IsOptional()
  @IsUUID7()
  shipmentId?: string; // Nếu có thì update, không có thì create

  @IsString()
  orderId: string;

  @IsEnum(ShippingProvider)
  provider: ShippingProvider;

  @IsString()
  @IsUUID7()
  @IsOptional()
  configId?: string; // Optional cho INTERNAL provider

  @IsOptional()
  @IsEnum(ShippingMethod)
  shippingMethod?: ShippingMethod;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ShipmentItemDto)
  items: ShipmentItemDto[];

  @IsObject()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer: CustomerDto;

  @IsObject()
  @ValidateNested()
  @Type(() => PickDto)
  pick: PickDto;

  @IsOptional()
  @IsNumber()
  codAmount?: number;

  @IsOptional()
  @IsNumber()
  codFailedAmount?: number;

  @IsOptional()
  @IsBoolean()
  isFreeShip?: boolean;

  @IsOptional()
  @IsString()
  transport?: string;

  @IsOptional()
  @IsString()
  pickOption?: string;

  @IsOptional()
  @IsString()
  pickDate?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsObject()
  providerMetadata?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isSendProvider?: boolean; // Flag để gửi sang provider ngay
}
