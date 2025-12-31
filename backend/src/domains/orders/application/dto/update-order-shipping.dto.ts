import { IsEnum, IsOptional, IsString } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { OrderStatus, ShippingProvider } from "src/shared/enums/order.enums";

export class UpdateOrderShippingDto {
  @IsEnum(ShippingProvider)
  shippingProvider: ShippingProvider;

  @IsString()
  trackingNumber: string;

  @IsOptional()
  @IsUUID7()
  configId?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  orderStatus?: OrderStatus;
}

