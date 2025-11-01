import { IsEnum } from "class-validator";
import { OrderStatus } from "src/shared/enums/order.enums";

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  orderStatus: OrderStatus;
}

