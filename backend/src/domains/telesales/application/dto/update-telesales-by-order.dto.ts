import { IsString, IsNotEmpty } from "class-validator";

export class UpdateTelesalesByOrderDto {
  /**
   * ID của order để tìm task và xử lý scheduled actions
   */
  @IsString()
  @IsNotEmpty()
  orderId: string;
}

