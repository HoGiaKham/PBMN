import { OrderShipmentEntity } from "../entities/order-shipment.entity";

export interface IOrderShipmentRepository {
  findById(id: string): Promise<OrderShipmentEntity | null>;
  findByOrderId(orderId: string): Promise<OrderShipmentEntity[]>;
  findByTrackingNumber(
    trackingNumber: string,
  ): Promise<OrderShipmentEntity | null>;
  create(entity: Partial<OrderShipmentEntity>): Promise<OrderShipmentEntity>;
  update(
    id: string,
    entity: Partial<OrderShipmentEntity>,
  ): Promise<OrderShipmentEntity>;
  delete(id: string): Promise<void>;
}
