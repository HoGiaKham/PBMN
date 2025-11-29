import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { OrderRepositoryToken, OrderItemRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity, OrderStatusTimeline } from "../../domain/entities/order.entity";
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

  private calculateTotalWeight(items?: UpdateOrderDto["items"]): number | undefined {
    if (!items || items.length === 0) {
      return undefined;
    }

    return items.reduce((sum, item) => {
      const itemWeight = typeof item.weight === "number" ? item.weight : 0;
      return sum + itemWeight * (item.quantity || 0);
    }, 0);
  }

  private buildStatusTimeline(
    current: OrderStatusTimeline | null | undefined,
    status: OrderStatus,
    hasChanged: boolean,
  ): OrderStatusTimeline {
    const nextTimeline: OrderStatusTimeline = { ...(current || {}) };
    const now = new Date();
    nextTimeline.statusUpdatedAt = now;

    if (hasChanged) {
      switch (status) {
        case OrderStatus.CONFIRMED:
          nextTimeline.confirmedAt = now;
          break;
        case OrderStatus.SHIPPED:
          nextTimeline.shippedAt = now;
          break;
        case OrderStatus.DELIVERED:
          nextTimeline.deliveredAt = now;
          break;
        case OrderStatus.CANCELLED:
          nextTimeline.cancelledAt = now;
          break;
        default:
          break;
      }
    }

    return nextTimeline;
  }

  private normalizeShippingAddress(
    address?: UpdateOrderDto["shippingAddress"],
  ):
    | {
        addressLine?: string;
        provinceId?: string;
        districtId?: string;
        wardId?: string;
        country: string;
      }
    | null {
    if (!address) {
      return null;
    }

    const normalizePart = (value?: string | null) => {
      const trimmed = value?.trim();
      return trimmed && trimmed.length > 0 ? trimmed : undefined;
    };

    return {
      addressLine: normalizePart(address.address),
      provinceId: address.provinceId || undefined,
      districtId: address.districtId || undefined,
      wardId: address.wardId || undefined,
      country: normalizePart(address.country) || "VN",
    };
  }

  async execute(id: string, userId: string, dto: UpdateOrderDto): Promise<OrderEntity> {
    const orderCheck = await this.findOrderById.execute(id);
    if (!orderCheck) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }

    return await this.dataSource.transaction(async (manager) => { 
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

      const normalizedShipping = this.normalizeShippingAddress(dto.shippingAddress);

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

      if (dto.orderStatus !== undefined) {
        const hasChanged = dto.orderStatus !== order.orderStatus;
        orderUpdates.orderStatus = dto.orderStatus;
        orderUpdates.statusTimeline = this.buildStatusTimeline(
          order.statusTimeline,
          dto.orderStatus,
          hasChanged,
        );
      }
      if (dto.cancelReason !== undefined)
        orderUpdates.cancelReason = dto.cancelReason;
      if (dto.channelId !== undefined) orderUpdates.channelId = dto.channelId;
      if (dto.paymentStatus !== undefined)
        orderUpdates.paymentStatus = dto.paymentStatus;
      if (dto.paymentMethod !== undefined)
        orderUpdates.paymentMethod = dto.paymentMethod;
      if (dto.shippingAddress !== undefined) {
        orderUpdates.shippingAddressLine = normalizedShipping?.addressLine;
        orderUpdates.shippingProvinceId = normalizedShipping?.provinceId;
        orderUpdates.shippingDistrictId = normalizedShipping?.districtId;
        orderUpdates.shippingWardId = normalizedShipping?.wardId;
        orderUpdates.shippingCountry = normalizedShipping?.country ?? "VN";
      }
      if (dto.notes !== undefined) orderUpdates.notes = dto.notes;
      if (dto.customerNote !== undefined)
        orderUpdates.customerNote = dto.customerNote;

      const recalculatedWeight = this.calculateTotalWeight(dto.items);
      if (recalculatedWeight !== undefined) {
        orderUpdates.totalWeight = recalculatedWeight;
      }

      await manager.update(OrderEntity, id, orderUpdates);

      if (dto.items && dto.items.length > 0) {
        await manager.delete(OrderItemEntity, { orderId: id });

        // Helper để normalize dimension, preserve existing value nếu không được cung cấp
        const normalizeDimension = (value?: number | null, existingValue?: number | null): number => {
          if (typeof value === "number" && !Number.isNaN(value)) {
            return value;
          }
          // Nếu có existing value, preserve nó thay vì set về 0
          if (typeof existingValue === "number" && !Number.isNaN(existingValue)) {
            return existingValue;
          }
          return 0;
        };

        // Build array của existing items để match theo index
        const existingItems = order.items && Array.isArray(order.items) ? order.items : [];

        const itemsToCreate = dto.items.map((item, index) => {
          // Match existing item theo index để preserve wlh nếu không được cung cấp mới
          const existingItem = existingItems[index] || null;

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
            // Preserve wlh từ existing item nếu không được cung cấp mới
            weight: normalizeDimension(item.weight, existingItem?.weight),
            length: normalizeDimension(item.length, existingItem?.length),
            width: normalizeDimension(item.width, existingItem?.width),
            height: normalizeDimension(item.height, existingItem?.height),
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

