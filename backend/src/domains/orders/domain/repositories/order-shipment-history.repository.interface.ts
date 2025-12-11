import { OrderShipmentHistoryEntity } from "../entities/order-shipment-history.entity";

export interface IOrderShipmentHistoryRepository {
  findByShipmentId(shipmentId: string): Promise<OrderShipmentHistoryEntity[]>;
  create(
    entity: Partial<OrderShipmentHistoryEntity>,
  ): Promise<OrderShipmentHistoryEntity>;
}
