import {
	BadRequestException,
	Inject,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
	ShipmentHistorySource,
	ShipmentStatus,
} from "src/shared/enums/order.enums";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource, EntityManager } from "typeorm";
import { IntegrationConfigEntity } from "../../../integration-config/domain/entities/integration-config.entity";
import { IIntegrationConfigRepository } from "../../../integration-config/domain/repositories/integration-config.repository.interface";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderShipmentHistoryEntity } from "../../domain/entities/order-shipment-history.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateOrderShippingDto } from "../dto/update-order-shipping.dto";
import {
	formatHistoryMessage,
	OrderHistoryAction,
	OrderHistoryLogMessage,
} from "../utils/order-history-log-messages.utils";
import {
	formatShipmentHistoryMessage,
	ShipmentHistoryAction,
	ShipmentHistoryLogMessage,
} from "../utils/shipment-history-log-messages.utils";

@Injectable()
export class UpdateOrderShippingUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly integrationConfigRepository: IIntegrationConfigRepository,
  ) {}

  async execute(
    orderId: string,
    userId: string,
    dto: UpdateOrderShippingDto,
  ): Promise<OrderEntity> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const shipmentHistoryRepo = manager.getRepository(
        OrderShipmentHistoryEntity,
      );
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

      // 1. Find order
      const order = await orderRepo.findOne({
        where: { id: orderId },
        relations: ["currentShipment"],
      });

      if (!order) {
        throw new NotFoundException(`Order with id ${orderId} not found`);
      }

      // 2. Validate config if provided
      let config: IntegrationConfigEntity | null = null;
      if (dto.configId) {
        config = await this.integrationConfigRepository.findById(dto.configId);
        if (!config) {
          throw new BadRequestException(
            `Integration config with id ${dto.configId} not found`,
          );
        }
        // Compare string values since IntegrationProvider and ShippingProvider are different enums
        // but they share the same string values for shipping providers
        if (String(config.provider) !== String(dto.shippingProvider)) {
          throw new BadRequestException(
            `Integration config provider ${config.provider} does not match shipping provider ${dto.shippingProvider}`,
          );
        }
      }

      // 3. Create or update shipment
      let shipment: OrderShipmentEntity;
      const existingShipment = order.currentShipment;

      if (existingShipment) {
        // Update existing shipment
        await shipmentRepo.update(existingShipment.id, {
          trackingNumber: dto.trackingNumber,
          shippingProvider: dto.shippingProvider,
          status: ShipmentStatus.PENDING,
          metadata: {
            ...existingShipment.metadata,
            configId: dto.configId || existingShipment.metadata?.configId,
            configName: config?.name || existingShipment.metadata?.configName,
          },
        });

        const updatedShipment = await shipmentRepo.findOne({
          where: { id: existingShipment.id },
        });

        if (!updatedShipment) {
          throw new NotFoundException(
            `Shipment with id ${existingShipment.id} not found after update`,
          );
        }
        shipment = updatedShipment;

        // Create history entry for shipment update
        await shipmentHistoryRepo.save(
          shipmentHistoryRepo.create({
            shipmentId: shipment.id,
            action: ShipmentHistoryAction.STATUS_CHANGED,
            oldStatus: existingShipment.status,
            newStatus: ShipmentStatus.PENDING,
            description: formatShipmentHistoryMessage(
              ShipmentHistoryLogMessage.SHIPMENT_UPDATED,
              {
                trackingCode: dto.trackingNumber,
                provider: dto.shippingProvider,
              },
            ),
            changes: {
              trackingNumber: dto.trackingNumber,
              provider: dto.shippingProvider,
              configId: dto.configId,
            },
            source: ShipmentHistorySource.INTERNAL,
            changedBy: userId,
          }),
        );
      } else {
        // Create new shipment
        shipment = await shipmentRepo.save(
          shipmentRepo.create({
            orderId: orderId,
            trackingNumber: dto.trackingNumber,
            shippingProvider: dto.shippingProvider,
            status: ShipmentStatus.PENDING,
            customer: {
              name: order.customer?.name || "",
              phone: order.customerPhone || "",
              address: order.shippingAddressLine || "",
              provinceId: order.shippingProvinceId,
              districtId: order.shippingDistrictId,
              wardId: order.shippingWardId,
            },
            metadata: {
              configId: dto.configId,
              configName: config?.name,
            },
            createdBy: userId,
            needCheck: false,
          }),
        );

        // Update order to link to new shipment
        await orderRepo.update(orderId, {
          currentShipmentId: shipment.id,
          lastShipmentId: shipment.id,
        });

        // Create history entry for shipment creation
        await shipmentHistoryRepo.save(
          shipmentHistoryRepo.create({
            shipmentId: shipment.id,
            action: ShipmentHistoryAction.STATUS_CHANGED,
            oldStatus: ShipmentStatus.DRAFT,
            newStatus: ShipmentStatus.PENDING,
            description: formatShipmentHistoryMessage(
              ShipmentHistoryLogMessage.SHIPMENT_CREATED_AND_SENT,
              {
                trackingCode: dto.trackingNumber,
              },
            ),
            changes: {
              trackingNumber: dto.trackingNumber,
              provider: dto.shippingProvider,
              configId: dto.configId,
            },
            source: ShipmentHistorySource.INTERNAL,
            changedBy: userId,
          }),
        );
      }

      // 4. Update order status if provided
      if (dto.orderStatus && dto.orderStatus !== order.orderStatus) {
        await orderRepo.update(orderId, {
          orderStatus: dto.orderStatus as any,
          updatedBy: userId,
        });

        // Create order history entry
        await orderHistoryRepo.save(
          orderHistoryRepo.create({
            orderId: orderId,
            action: OrderHistoryAction.STATUS_CHANGED,
            oldStatus: order.orderStatus,
            newStatus: dto.orderStatus as any,
            description: formatHistoryMessage(
              OrderHistoryLogMessage.STATUS_CHANGED,
              {
                oldStatus: order.orderStatus,
                newStatus: dto.orderStatus,
              },
            ),
            changes: {
              orderNumber: order.orderNumber,
              previousStatus: order.orderStatus,
              newStatus: dto.orderStatus,
            },
            changedBy: userId,
            source: ShipmentHistorySource.INTERNAL,
          }),
        );
      }

      // 5. Return updated order
      const updatedOrder = await orderRepo.findOne({
        where: { id: orderId },
        relations: ["currentShipment", "customer"],
      });

      if (!updatedOrder) {
        throw new NotFoundException(
          `Order with id ${orderId} not found after update`,
        );
      }

      return updatedOrder;
    });
  }
}

