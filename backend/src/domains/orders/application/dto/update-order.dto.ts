import { PartialType } from "@nestjs/mapped-types";
import { CreateOrderDto } from "./create-order.dto";
import { IsEnum, IsOptional, IsString } from "class-validator";
import { OrderStatus } from "src/shared/enums/order.enums";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class UpdateOrderDto extends PartialType(CreateOrderDto) {
  @IsString() 
  @IsUUID7()
  orderId: string;

  @IsEnum(OrderStatus)
  @IsOptional()
  orderStatus?: OrderStatus;

  @IsString()
  @IsOptional()
  trackingNumber?: string;

  @IsString()
  @IsOptional()
  cancelReason?: string;
}
