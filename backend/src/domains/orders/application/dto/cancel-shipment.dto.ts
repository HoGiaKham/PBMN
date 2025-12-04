import { IsString } from "class-validator";

/**
 * DTO để hủy vận đơn
 * Chỉ cần orderId và orderShipmentId
 * configId sẽ được lấy từ shipment record
 */
export class CancelShipmentDto {
  @IsString()
  orderId: string;

  @IsString()
  orderShipmentId: string;
}

