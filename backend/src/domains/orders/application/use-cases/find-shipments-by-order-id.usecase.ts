import { Inject, Injectable } from "@nestjs/common";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";

@Injectable()
export class FindShipmentsByOrderIdUseCase {
  constructor(
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) {}

  async execute(orderId: string): Promise<OrderShipmentEntity[]> {
    return this.shipmentRepository.findByOrderId(orderId);
  }
}

