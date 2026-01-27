import { IsNumber, IsOptional, Min } from "class-validator";

export class UpdateOrderItemDto {
  @IsNumber()
  @Min(0)
  quantity: number;

  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;
}
