import { IsEnum } from "class-validator";
import { ShipmentStatus } from "src/shared/enums/order.enums";

export class UpdateShipmentStatusDto {
  @IsEnum(ShipmentStatus)
  status: ShipmentStatus;
}

