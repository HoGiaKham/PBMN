import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { InjectDataSource } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { OrderEntity } from "./entities/order.entity";
import { OrderItemEntity } from "./entities/order-item.entity";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto";
import { CustomersService } from "../customers/customers.service";
import { OrderStatus, OrderType } from "src/shared/enums/order.enums";
import { GetOrderDto } from "./dto/get-order.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly orderRepository: Repository<OrderEntity>,

    @InjectRepository(OrderItemEntity)
    private readonly orderItemRepository: Repository<OrderItemEntity>,

    @InjectDataSource()
    private readonly dataSource: DataSource,

    private readonly customersService: CustomersService,
  ) {}

  /**
   * Tạo đơn hàng mới
   */
  async create(userId: string, dto: CreateOrderDto): Promise<OrderEntity> {
    // 1. Handle customer
    let customerId = dto.customerId;

    if (!customerId && dto.sourcePlatformId) {
      // Tìm hoặc tạo customer từ PSID
      const customer = await this.customersService.findOrCreateByPsid(
        dto.sourcePlatformId,
        dto.customerName,
      );
      customerId = customer.id;

      // Update customer info if provided
      if (dto.customerPhone || dto.customerEmail) {
        const phones = dto.customerPhone ? [dto.customerPhone] : undefined;
        await this.customersService.update(customer.id, {
          phones,
          email: dto.customerEmail,
        });
      }
    }

    // 2. Calculate totals
    const subtotal = dto.items.reduce((sum, item) => {
      return sum + item.quantity * item.price;
    }, 0);

    const discount = dto.discount || 0;
    const shippingFee = dto.freeShipping ? 0 : dto.shippingFee || 0;
    const tax = dto.tax || 0;
    const totalAmount = subtotal - discount + shippingFee + tax;

    // 3. Create order
    const order = await this.orderRepository.save(
      this.orderRepository.create({
        orderType: dto.orderType || OrderType.INBOX,
        conversationId: dto.conversationId,
        sourcePlatformId: dto.sourcePlatformId,
        channelId: dto.channelId,
        customerId,
        orderStatus: OrderStatus.NEW,
        subtotal,
        discount,
        shippingFee,
        tax,
        totalAmount,
        paymentStatus: dto.paymentStatus,
        paymentMethod: dto.paymentMethod,
        shippingAddress: dto.shippingAddress,
        shippingMethod: dto.shippingMethod,
        shippingProvider: dto.shippingProvider,
        notes: dto.notes,
        customerNote: dto.customerNote,
        createdBy: userId,
      }),
    );

    // 4. Create order items
    const itemsToCreate = dto.items.map((item) => {
      return this.orderItemRepository.create({
        orderId: order.id,
        title: item.title,
        subtitle: item.subtitle,
        quantity: item.quantity,
        price: item.price,
        total: item.quantity * item.price,
        imageUrl: item.imageUrl,
        sku: item.sku,
        productId: item.productId,
      });
    });

    await this.orderItemRepository.save(itemsToCreate);

    // 5. Return order with items and relations
    const createdOrder = await this.findById(order.id);

    if (!createdOrder) {
      throw new Error(`Order with id ${order.id} not found after creation`);
    }

    return createdOrder;
  }

  /**
   * Lấy tất cả đơn hàng
   */
  async findAll(
    userId: string,
    payload: GetOrderDto,
  ): Promise<PaginatedResult<OrderEntity>> {
    const { page, limit, status, customerName, creatorName } = payload;
    const skip = (page - 1) * limit;

    const query = this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"]);

    // Filter by status
    if (status) {
      query.andWhere("order.orderStatus = :status", { status });
    }

    // Filter by customer name
    if (customerName) {
      query.andWhere("customer.name LIKE :customerName", {
        customerName: `%${customerName}%`,
      });
    }

    // Filter by creator name
    if (creatorName) {
      query.andWhere("creator.fullName LIKE :creatorName", {
        creatorName: `%${creatorName}%`,
      });
    }

    const total = await query.getCount();

    const data = await query
      .orderBy("order.createdAt", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return { data, total, page, limit };
  }

  /**
   * Lấy đơn hàng theo ID
   */
  async findById(id: string): Promise<OrderEntity | null> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .where("order.id = :id", { id })
      .getOne();
  }

  /**
   * Lấy đơn hàng theo conversation ID
   */
  async findByConversationId(conversationId: string): Promise<OrderEntity[]> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .where("order.conversationId = :conversationId", { conversationId })
      .orderBy("order.createdAt", "DESC")
      .getMany();
  }

  /**
   * Lấy đơn hàng theo customer ID
   */
  async findByCustomerId(customerId: string): Promise<OrderEntity[]> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .where("order.customerId = :customerId", { customerId })
      .orderBy("order.createdAt", "DESC")
      .getMany();
  }

  /**
   * Cập nhật đơn hàng - Logic đơn giản giống create
   */
  async update(
    id: string,
    userId: string,
    dto: UpdateOrderDto,
  ): Promise<OrderEntity> {
    // Check if order exists first
    const orderCheck = await this.findById(id);
    if (!orderCheck) {
      throw new Error(`Order with id ${id} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      // Get order within transaction to ensure consistency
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
        throw new Error(`Order with id ${id} not found`);
      }
      // 1. Update customer nếu có customerId
      if (dto.customerId) {
        if (dto.customerName || dto.customerPhone || dto.customerEmail) {
          await this.customersService.update(dto.customerId, {
            name: dto.customerName,
            phones: dto.customerPhone ? [dto.customerPhone] : undefined,
            email: dto.customerEmail,
          });
        }
      }

      // 2. Calculate totals
      const subtotal =
        dto.items && dto.items.length > 0
          ? dto.items.reduce((sum, item) => sum + item.quantity * item.price, 0)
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

      // 3. Update order entity
      const orderUpdates: Partial<OrderEntity> = {
        subtotal,
        discount,
        shippingFee,
        tax,
        totalAmount,
        updatedBy: userId,
      };

      // Update các field khác nếu có
      if (dto.orderStatus !== undefined)
        orderUpdates.orderStatus = dto.orderStatus;
      if (dto.trackingNumber !== undefined)
        orderUpdates.trackingNumber = dto.trackingNumber;
      if (dto.cancelReason !== undefined)
        orderUpdates.cancelReason = dto.cancelReason;
      if (dto.channelId !== undefined) orderUpdates.channelId = dto.channelId;
      if (dto.paymentStatus !== undefined)
        orderUpdates.paymentStatus = dto.paymentStatus;
      if (dto.paymentMethod !== undefined)
        orderUpdates.paymentMethod = dto.paymentMethod;
      if (dto.shippingAddress !== undefined)
        orderUpdates.shippingAddress = dto.shippingAddress;
      if (dto.shippingMethod !== undefined)
        orderUpdates.shippingMethod = dto.shippingMethod;
      if (dto.shippingProvider !== undefined)
        orderUpdates.shippingProvider = dto.shippingProvider;
      if (dto.notes !== undefined) orderUpdates.notes = dto.notes;
      if (dto.customerNote !== undefined)
        orderUpdates.customerNote = dto.customerNote;

      // Auto-update timestamps based on status change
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

      // Use transaction manager for repository operations
      await manager.update(OrderEntity, id, orderUpdates);

      // 4. Update items nếu có
      if (dto.items && dto.items.length > 0) {
        // Delete old items
        await manager.delete(OrderItemEntity, { orderId: id });

        // Create new items
        const itemsToCreate = dto.items.map((item) => {
          return manager.create(OrderItemEntity, {
            orderId: id,
            title: item.title,
            subtitle: item.subtitle,
            quantity: item.quantity,
            price: item.price,
            total: item.quantity * item.price,
            imageUrl: item.imageUrl,
            sku: item.sku,
            productId: item.productId,
          });
        });

        await manager.save(OrderItemEntity, itemsToCreate);
      }

      // 5. Return updated order with full relations
      const updatedOrder = await this.findById(id);

      if (!updatedOrder) {
        throw new Error(`Order with id ${id} not found after update`);
      }

      return updatedOrder;
    });
  }

  /**
   * Cập nhật trạng thái đơn hàng
   */
  async updateStatus(
    id: string,
    userId: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderEntity> {
    const order = await this.findById(id);

    if (!order) {
      throw new Error(`Order with id ${id} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      const orderUpdates: Partial<OrderEntity> = {
        orderStatus: dto.orderStatus,
        updatedBy: userId,
        statusUpdatedAt: new Date(),
      };

      // Auto-update timestamps based on status change
      if (dto.orderStatus !== order.orderStatus) {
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

      // Return updated order
      const updatedOrder = await this.findById(id);
      if (!updatedOrder) {
        throw new Error(`Order with id ${id} not found after update`);
      }

      return updatedOrder;
    });
  }

  /**
   * Xóa đơn hàng
   */
  async delete(id: string): Promise<void> {
    await this.orderRepository.delete(id);
  }
}
