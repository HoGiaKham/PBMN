import { IsNumber } from "class-validator";

export class UpdateOrderPaymentDto {
  @IsNumber()
  totalAmount: number;
}
