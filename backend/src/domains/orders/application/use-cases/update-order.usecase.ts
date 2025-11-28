import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { OrderRepositoryToken, OrderItemRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderItemEntity } from "../../domain/entities/order-item.entity";
import { UpdateOrderDto } from "../dto/update-order.dto";
import { OrderStatus } from "src/shared/enums/order.enums";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { IOrderItemRepository } from "../../domain/repositories/order-item.repository.interface";
import { CustomersService } from "../../../customers/customers.service";
import { FindOrderByIdUseCase } from "./find-order-by-id.usecase";

@Injectable()
export class UpdateOrderUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @Inject(OrderItemRepositoryToken)
    private readonly orderItemRepository: IOrderItemRepository,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly customersService: CustomersService,
    private readonly findOrderById: FindOrderByIdUseCase,
  ) {}

  async execute(id: string, userId: string, dto: UpdateOrderDto): Promise<OrderEntity> {
    const orderCheck = await this.findOrderById.execute(id);
    if (!orderCheck) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderItemRepo = manager.getRepository(OrderItemEntity);

      const order = await manager
        .createQueryBuilder(OrderEntity, "order")
        .leftJoinAndSelect("order.customer", "customer")
        .leftJoinAndSelect("order.items", "items")
        .leftJoin("order.creator", "creator")
        .addSelect(["creator.id", "creator.fullName"])
        .leftJoin("order.updater", "updater")
        .addSelect(["updater.id", "updater.fullName"])
        .where("order.id = :id", { id })
        .getOne();

      if (!order) {
        throw new NotFoundException(`Order with id ${id} not found`);
      }

      const { customerId: updatedCustomerId } =
        await this.customersService.syncCustomerFromOrder({
          customerId: dto.customerId || order.customerId,
          sourcePlatformId: dto.sourcePlatformId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail,
        });

      const subtotal =
        dto.items && dto.items.length > 0
          ? dto.items.reduce((sum, item) => {
              if (item.isGift) {
                return sum;
              }
              return sum + item.quantity * item.price;
            }, 0)
          : order.subtotal;

      const discount =
        dto.discount !== undefined ? dto.discount : order.discount;
      const shippingFee = dto.freeShipping
        ? 0
        : dto.shippingFee !== undefined
          ? dto.shippingFee
          : order.shippingFee;
      const tax = dto.tax !== undefined ? dto.tax : order.tax;
      const totalAmount = subtotal - discount + shippingFee + tax;

      const orderUpdates: Partial<OrderEntity> = {
        subtotal,
        discount,
        shippingFee,
        tax,
        totalAmount,
        updatedBy: userId,
      };

      if (dto.customerPhone !== undefined) {
        orderUpdates.customerPhone = dto.customerPhone;
      }

      if (updatedCustomerId !== order.customerId) {
        orderUpdates.customerId = updatedCustomerId;
      }

      if (dto.orderStatus !== undefined)
        orderUpdates.orderStatus = dto.orderStatus;
      if (dto.cancelReason !== undefined)
        orderUpdates.cancelReason = dto.cancelReason;
      if (dto.channelId !== undefined) orderUpdates.channelId = dto.channelId;
      if (dto.paymentStatus !== undefined)
        orderUpdates.paymentStatus = dto.paymentStatus;
      if (dto.paymentMethod !== undefined)
        orderUpdates.paymentMethod = dto.paymentMethod;
      if (dto.shippingAddress !== undefined)
        orderUpdates.shippingAddress = dto.shippingAddress;
      if (dto.notes !== undefined) orderUpdates.notes = dto.notes;
      if (dto.customerNote !== undefined)
        orderUpdates.customerNote = dto.customerNote;

      if (dto.orderStatus && dto.orderStatus !== order.orderStatus) {
        orderUpdates.statusUpdatedAt = new Date();
        switch (dto.orderStatus) {
          case OrderStatus.CONFIRMED:
            orderUpdates.confirmedAt = new Date();
            break;
          case OrderStatus.SHIPPED:
            orderUpdates.shippedAt = new Date();
            break;
          case OrderStatus.DELIVERED:
            orderUpdates.deliveredAt = new Date();
            orderUpdates.actualDeliveryDate = new Date();
            break;
          case OrderStatus.CANCELLED:
            orderUpdates.cancelledAt = new Date();
            break;
        }
      }

      await manager.update(OrderEntity, id, orderUpdates);

      if (dto.items && dto.items.length > 0) {
        await manager.delete(OrderItemEntity, { orderId: id });

        const itemsToCreate = dto.items.map((item) => {
          return manager.create(OrderItemEntity, {
            orderId: id,
            title: item.title,
            subtitle: item.subtitle,
            quantity: item.quantity,
            price: item.price,
            total: item.isGift ? 0 : item.quantity * item.price,
            imageUrl: item.imageUrl,
            sku: item.sku,
            productId: item.productId,
            isGift: item.isGift || false,
          });
        });

        await manager.save(OrderItemEntity, itemsToCreate);
      }

      const updatedOrder = await this.findOrderById.execute(id);
      if (!updatedOrder) {
        throw new NotFoundException(`Order with id ${id} not found after update`);
      }

      return updatedOrder;
    });
  }
}

