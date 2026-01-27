import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import {
  OrderHistoryAction,
  ShipmentHistorySource,
  ShipmentStatus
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
  ShipmentHistoryAction
} from "../utils/history-log-messages.utils";

// Cập nhật đơn vị vận chuyển cho đơn hàng
@Injectable()
export class UpdateOrderShippingUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly integrationConfigRepository: IIntegrationConfigRepository,
  ) { }

  async execute(
    orderId: string,
    user: User,
    dto: UpdateOrderShippingDto,
  ): Promise<OrderEntity> {
    const userId = user.id;
    const userName = user.username;
    const userFullName = user.fullName;

    return this.dataSource.transaction(async (manager: EntityManager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const shipmentHistoryRepo = manager.getRepository(OrderShipmentHistoryEntity);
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

      // 3. Tạo hoặc cập nhật vận đơn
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
        await shipmentHistoryRepo.save({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.UPDATED,
          description: `Nhân viên ${userFullName} (${userName}) đã cập nhật thông tin đơn vị vận chuyển cho đơn hàng #${order.orderNumber}`,
          changes: {
            status: {
              old: existingShipment.status,
              new: ShipmentStatus.PENDING,
            },
            trackingNumber: {
              old: existingShipment.trackingNumber,
              new: dto.trackingNumber,
            },
            provider: {
              old: existingShipment.shippingProvider,
              new: dto.shippingProvider,
            },
          },
          source: ShipmentHistorySource.INTERNAL,
          changedBy: userId,
        });
      } else {
        // Create new shipment
        shipment = await shipmentRepo.save(
          shipmentRepo.create({
            orderId: orderId,
            trackingNumber: dto.trackingNumber,
            shippingProvider: dto.shippingProvider,
            status: ShipmentStatus.PENDING,
            customer: {
              name: order.customer?.name,
              phone: order.customerPhone,
              address: order.shippingAddressLine,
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
        await shipmentHistoryRepo.save({
          shipmentId: shipment.id,
          action: ShipmentHistoryAction.UPDATED,
          description: `Nhân viên ${userFullName} (${userName}) đã gán đơn vị vận chuyển cho đơn hàng #${order.orderNumber}`,
          changes: {
            trackingNumber: {
              old: null,
              new: dto.trackingNumber,
            },
            provider: {
              old: null,
              new: dto.shippingProvider,
            },
            configId: {
              old: null,
              new: dto.configId,
            },
          },
          source: ShipmentHistorySource.INTERNAL,
          changedBy: userId,
        });
      }

      // 4. Cập nhật trạng thái đơn hàng gốc nếu có thay đổi
      if (dto.orderStatus && dto.orderStatus !== order.orderStatus) {
        await orderRepo.update(orderId, {
          orderStatus: dto.orderStatus,
          updatedBy: userId,
        });

        // Lưu lịch sử đơn hàng
        await orderHistoryRepo.save({
          orderId: orderId,
          action: OrderHistoryAction.STATUS_CHANGED,
          description: `Nhân viên ${userFullName} (${userName}) đã cập nhật trạng thái đơn hàng #${order.orderNumber}`,
          changes: {
            status: {
              old: order.orderStatus,
              new: dto.orderStatus,
            },
          },
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        });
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

