import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";

@Injectable()
export class FindShipmentByIdUseCase {
  constructor(
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) {}

  async execute(id: string): Promise<OrderShipmentEntity> {
    const shipment = await this.shipmentRepository.findById(id);
    if (!shipment) {
      throw new NotFoundException(`Shipment with id ${id} not found`);
    }
    return shipment;
  }
}

