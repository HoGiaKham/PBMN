import { IsEnum, IsString, IsObject, IsOptional, ValidateNested, IsUUID } from "class-validator";
import { Type } from "class-transformer";
import { ShippingProvider, ShippingMethod } from "src/shared/enums/order.enums";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateShipmentDto {
  @IsString()
  orderId: string;

  @IsEnum(ShippingProvider)
  provider: ShippingProvider;

  @IsString()
  @IsUUID()
  configId: string; // Integration config ID (uuidv7)

  @IsOptional()
  @IsEnum(ShippingMethod)
  shippingMethod?: ShippingMethod;

  @IsObject()
  @ValidateNested()
  @Type(() => Object)
  payload: CreateShipmentPayload;
}

