import { IsArray, IsEnum, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { ShippingProvider } from "src/shared/enums/order.enums";

/**
 * Order item để in mã vận đơn
 */
class PrintLabelOrderItemDto {
  @IsString()
  shipmentId: string;

  @IsString()
  orderId: string;

  @IsString()
  trackingCode: string;

  @IsString()
  configId: string;

  @IsEnum(ShippingProvider)
  shippingProvider: ShippingProvider;
}

/**
 * DTO để in mã vận đơn
 * Nhận mảng orders để có thể in nhiều mã vận đơn cùng lúc
 */
export class PrintShipmentLabelDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PrintLabelOrderItemDto)
  orders: PrintLabelOrderItemDto[];
}

