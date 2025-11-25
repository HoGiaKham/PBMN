import { Injectable, Inject } from "@nestjs/common";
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
import {
  OrderStatisticsResponse,
  OrderStatisticsItem,
} from "./dto/order-statistics-response.dto";
import { GetOrderStatisticsDto } from "./dto/get-order-statistics.dto";
import {
  OrderDashboardResponse,
  OrderDashboardData,
} from "./dto/order-dashboard-response.dto";
import { GetOrderDashboardDto } from "./dto/get-order-dashboard.dto";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { TelesalesTaskLogEntity } from "../telesales/domain/entities/telesales-task-log.entity";
import { ITelesalesTaskLogRepository } from "../telesales/domain/repositories/telesales-task-log.repository.interface";
import { TelesalesTaskLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { CustomerSource, CustomerType, CustomerStatus } from "src/shared/enums/customer.enums";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { buildPhoneVariantsFromList } from "src/common/helper/handle-phone-number.helper";
import { formatPhoneToNewObject } from "src/common/helper/handle-phone-number.helper";
import { CustomerMetadata, CustomerSourceMetadata } from "../customers/entities/customer.entity";

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly orderRepository: Repository<OrderEntity>,

    @InjectRepository(OrderItemEntity)
    private readonly orderItemRepository: Repository<OrderItemEntity>,

    @InjectRepository(TelesalesTaskEntity)
    private readonly taskRepository: Repository<TelesalesTaskEntity>,

    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,

    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,

    @InjectDataSource()
    private readonly dataSource: DataSource,

    private readonly customersService: CustomersService,
  ) {}

  /**
   * Map TelesalesTaskSourceType sang CustomerSource
   */
  private mapTaskSourceToCustomerSource(
    sourceType?: TelesalesTaskSourceType,
  ): CustomerSource {
    if (!sourceType) {
      return CustomerSource.MANUAL;
    }

    switch (sourceType) {
      case TelesalesTaskSourceType.FACEBOOK_PAGE:
      case TelesalesTaskSourceType.FACEBOOK_ADS:
      case TelesalesTaskSourceType.FACEBOOK_POST:
        return CustomerSource.FACEBOOK;
      case TelesalesTaskSourceType.LADI_PAGE:
        return CustomerSource.WEBSITE;
      default:
        return CustomerSource.MANUAL;
    }
  }

  /**
   * Merge phones arrays, tránh trùng lặp
   */
  private mergePhones(
    existingPhones: Array<{ international: string; national: string }> | undefined | null,
    newPhones: Array<{ international: string; national: string }>,
  ): Array<{ international: string; national: string }> {
    const merged = existingPhones ? [...existingPhones] : [];

    newPhones.forEach((newPhone) => {
      const exists = merged.some(
        (p) =>
          p.international === newPhone.international ||
          p.national === newPhone.national,
      );
      if (!exists) {
        merged.push(newPhone);
      }
    });

    return merged;
  }

  /**
   * Merge customer metadata, tránh trùng lặp sources
   */
  private mergeCustomerMetadata(
    existingMetadata: CustomerMetadata | undefined | null,
    taskMetadata: any,
  ): CustomerMetadata {
    const existingSources = existingMetadata?.sources || [];
    const newSources: CustomerSourceMetadata[] = [];

    // Tạo source mới từ task metadata nếu có đủ thông tin
    // taskMetadata có thể có pageId, psid, conversationId trực tiếp hoặc trong nested object
    const pageId = taskMetadata?.pageId || taskMetadata?.channelId;
    const conversationId = taskMetadata?.conversationId;
    const psid = taskMetadata?.psid;

    if (pageId && conversationId && psid) {
      const newSource: CustomerSourceMetadata = {
        pageId: String(pageId),
        conversationId: String(conversationId),
        psid: String(psid),
      };

      // Thêm phones từ task metadata nếu có (có thể là array hoặc object)
      if (taskMetadata.phones) {
        if (Array.isArray(taskMetadata.phones)) {
          newSource.phones = taskMetadata.phones.map((p: any) => ({
            international: p.international || p.internationalNumber || "",
            national: p.national || p.nationalNumber || p.formattedNumber || "",
          }));
        }
      }

      // Check xem source đã tồn tại chưa (dựa trên pageId và psid)
      const sourceExists = existingSources.some(
        (s) => s.pageId === newSource.pageId && s.psid === newSource.psid,
      );

      if (!sourceExists) {
        newSources.push(newSource);
      }
    }

    return {
      sources: [...existingSources, ...newSources],
    };
  }

  /**
   * Tạo đơn hàng mới
   */
  async create(userId: string, dto: CreateOrderDto): Promise<OrderEntity> {
    // Sử dụng transaction để đảm bảo atomicity
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      const customerRepo = manager.getRepository(CustomerEntity);
      const logRepo = manager.getRepository(TelesalesTaskLogEntity);

      // 1. Xử lý customer: nếu có customerId thì check trong DB, nếu không thì tạo mới
      let finalCustomerId: string | null = null;

      // Load task đầy đủ nếu có taskId để lấy thông tin cho customer
      let task: TelesalesTaskEntity | null = null;
      if (dto.taskId) {
        task = await taskRepo.findOne({
          where: { id: dto.taskId },
        });
      }

      if (dto.customerId) {
        // Check xem customerId có tồn tại trong DB không
        const existingCustomer = await customerRepo.findOne({
          where: { id: dto.customerId },
        });

        if (existingCustomer) {
          finalCustomerId = dto.customerId;
          // Cập nhật thông tin customer nếu có thay đổi
          const updateData: Partial<CustomerEntity> = {};
          if (dto.customerName && dto.customerName !== existingCustomer.name) {
            updateData.name = dto.customerName;
          }
          if (dto.customerEmail && dto.customerEmail !== existingCustomer.email) {
            updateData.email = dto.customerEmail;
          }
          if (dto.customerPhone) {
            const phoneObject = formatPhoneToNewObject(dto.customerPhone);
            updateData.phones = this.mergePhones(existingCustomer.phones, [phoneObject]);
          }

          // Merge metadata từ task nếu có
          if (task?.metadata) {
            updateData.metadata = this.mergeCustomerMetadata(
              existingCustomer.metadata,
              task.metadata,
            );
          }

          // Merge phones từ task nếu có
          if (task?.phones && Array.isArray(task.phones)) {
            const taskPhones = task.phones.map((p) => ({
              international: p.international || "",
              national: p.national || "",
            }));
            updateData.phones = this.mergePhones(
              updateData.phones || existingCustomer.phones,
              taskPhones,
            );
          }

          if (Object.keys(updateData).length > 0) {
            await customerRepo.update(dto.customerId, updateData);
          }
        } else {
          // CustomerId không tồn tại, sẽ tạo customer mới ở bước sau
          finalCustomerId = null;
        }
      }

      // Nếu không có customerId hoặc customerId không tồn tại, tạo customer mới
      if (!finalCustomerId && dto.customerPhone && dto.customerName) {
        // Build phones từ dto và task
        const phoneVariants = buildPhoneVariantsFromList([dto.customerPhone]);
        let phones = phoneVariants.map((p) => ({
          international: p.international,
          national: p.national,
        }));

        // Merge với phones từ task nếu có
        if (task?.phones && Array.isArray(task.phones)) {
          const taskPhones = task.phones.map((p) => ({
            international: p.international || "",
            national: p.national || "",
          }));
          phones = this.mergePhones(phones, taskPhones);
        }

        // Build metadata từ task nếu có
        let metadata: CustomerMetadata | undefined = undefined;
        if (task?.metadata) {
          metadata = this.mergeCustomerMetadata(null, task.metadata);
        }

        // Xác định source từ task hoặc mặc định
        const source = task?.sourceType
          ? this.mapTaskSourceToCustomerSource(task.sourceType)
          : CustomerSource.MANUAL;

        // Build addresses từ shippingAddress nếu có
        let addresses: Array<{
          address?: string;
          city?: string;
          state?: string;
          postalCode?: string;
          country?: string;
          isDefault?: boolean;
        }> | undefined = undefined;

        if (dto.shippingAddress) {
          addresses = [
            {
              address: dto.shippingAddress.address,
              city: dto.shippingAddress.city,
              state: dto.shippingAddress.state,
              postalCode: dto.shippingAddress.postalCode,
              country: dto.shippingAddress.country || "VN",
              isDefault: true,
            },
          ];
        }

        const newCustomer = await customerRepo.save(
          customerRepo.create({
            name: dto.customerName,
            email: dto.customerEmail || undefined,
            phones: phones.length > 0 ? phones : undefined,
            addresses: addresses,
            source: source,
            type: CustomerType.INDIVIDUAL, // Mặc định
            status: CustomerStatus.ACTIVE, // Mặc định
            metadata: metadata,
          }),
        );

        finalCustomerId = newCustomer.id;
      }

      // 2. Calculate totals (bỏ qua hàng tặng kèm)
      const subtotal = dto.items.reduce((sum, item) => {
        if (item.isGift) {
          return sum; // Không tính hàng tặng kèm vào subtotal
        }
        return sum + item.quantity * item.price;
      }, 0);

      const discount = dto.discount || 0;
      const shippingFee = dto.freeShipping ? 0 : dto.shippingFee || 0;
      const tax = dto.tax || 0;
      const totalAmount = subtotal - discount + shippingFee + tax;

      // 3. Create order
      const order = await orderRepo.save(
        orderRepo.create({
          orderType: dto.orderType || OrderType.INBOX,
          conversationId: dto.conversationId,
          sourcePlatformId: dto.sourcePlatformId,
          channelId: dto.channelId,
          customerId: finalCustomerId,
          customerPhone: dto.customerPhone, // Lưu số điện thoại riêng
          orderStatus: OrderStatus.NEW,
          subtotal,
          discount,
          shippingFee,
          tax,
          totalAmount,
          paymentStatus: dto.paymentStatus,
          paymentMethod: dto.paymentMethod,
          shippingAddress: dto.shippingAddress,
          notes: dto.notes,
          customerNote: dto.customerNote,
          createdBy: userId,
        }),
      );

      // 4. Create order items
      const itemsToCreate = dto.items.map((item) => {
        return orderItemRepo.create({
          orderId: order.id,
          title: item.title,
          subtitle: item.subtitle,
          quantity: item.quantity,
          price: item.price,
          total: item.isGift ? 0 : item.quantity * item.price, // Total = 0 nếu là hàng tặng kèm
          imageUrl: item.imageUrl,
          sku: item.sku,
          productId: item.productId,
          isGift: item.isGift || false,
        });
      });

      await orderItemRepo.save(itemsToCreate);

      // 5. Nếu có taskId, update task với orderId và customerId, đồng thời ghi log
      if (dto.taskId) {
        const task = await taskRepo.findOne({ where: { id: dto.taskId } });
        if (task) {
          // Update task với orderId và customerId
          await taskRepo.update(dto.taskId, {
            orderId: order.id,
            customerId: finalCustomerId || undefined,
          });

          // Ghi log cho task về việc tạo order
          // Load lại order để có orderNumber (có thể được generate tự động bởi DB)
          const orderWithNumber = await orderRepo.findOne({ 
            where: { id: order.id },
            select: ["id", "orderNumber"],
          });
          await logRepo.save(
            logRepo.create({
              taskId: dto.taskId,
              activityType: TelesalesActivityType.UPDATED,
              userId: userId,
              description: `Đã tạo đơn hàng${orderWithNumber?.orderNumber ? ` #${orderWithNumber.orderNumber}` : ""}${finalCustomerId ? ` và gán khách hàng` : ""}`,
              metadata: {
                orderId: order.id,
                orderNumber: orderWithNumber?.orderNumber || undefined,
                customerId: finalCustomerId || undefined,
              },
            }),
          );
        }
      }

      // 6. Load order với items và relations trong transaction
      const createdOrder = await orderRepo
        .createQueryBuilder("order")
        .leftJoinAndSelect("order.customer", "customer")
        .leftJoinAndSelect("order.items", "items")
        .leftJoin("order.creator", "creator")
        .addSelect(["creator.id", "creator.fullName"])
        .leftJoin("order.updater", "updater")
        .addSelect(["updater.id", "updater.fullName"])
        .where("order.id = :id", { id: order.id })
        .getOne();

      if (!createdOrder) {
        throw new Error(`Order with id ${order.id} not found after creation`);
      }

      return createdOrder;
    });
  }

  /**
   * Lấy tất cả đơn hàng
   */
  async findAll(
    userId: string,
    payload: GetOrderDto,
  ): Promise<PaginatedResult<OrderEntity>> {
    const { page, limit, status, search } = payload;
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

    // Search by orderNumber, externalOrderId, or creator name
    if (search) {
      query.andWhere(
        "(CAST(order.orderNumber AS TEXT) LIKE :search OR order.externalOrderId LIKE :search OR creator.fullName LIKE :search)",
        { search: `%${search}%` },
      );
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
   * Tra cứu đơn hàng theo phone, psid, hoặc conversationId
   * Tìm orders theo:
   * - phone: customer_phone hoặc customer.phones (JSONB array)
   * - psid: source_platform_id hoặc customer.metadata.sources.psid
   * - conversationId: conversation_id
   */
  async lookupOrders(params: {
    phone?: string;
    psid?: string;
    conversationId?: string;
  }): Promise<OrderEntity[]> {
    const { phone, psid, conversationId } = params;

    if (!phone && !psid && !conversationId) {
      return [];
    }

    const queryBuilder = this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"]);

    const conditions: string[] = [];
    const parameters: Record<string, any> = {};

    // Tìm theo conversationId
    if (conversationId) {
      conditions.push("order.conversationId = :conversationId");
      parameters.conversationId = conversationId;
    }

    // Tìm theo psid: source_platform_id hoặc customer.metadata.sources.psid
    if (psid) {
      parameters.psid = psid;
      const psidConditions: string[] = [
        "order.sourcePlatformId = :psid",
        `EXISTS (
          SELECT 1 
          FROM jsonb_array_elements(customer.metadata->'sources') AS source_elem
          WHERE source_elem->>'psid' = CAST(:psid AS text)
        )`,
      ];
      conditions.push(`(${psidConditions.join(" OR ")})`);
    }

    // Tìm theo phone: customer_phone hoặc customer.phones (JSONB array)
    if (phone) {
      parameters.phone = phone;
      const phoneConditions: string[] = [
        "order.customerPhone = :phone",
        `EXISTS (
          SELECT 1 
          FROM jsonb_array_elements(customer.phones) AS phone_elem
          WHERE phone_elem->>'international' = CAST(:phone AS text) 
             OR phone_elem->>'national' = CAST(:phone AS text)
        )`,
      ];
      conditions.push(`(${phoneConditions.join(" OR ")})`);
    }

    if (conditions.length > 0) {
      queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);
    }

    return queryBuilder.orderBy("order.createdAt", "DESC").getMany();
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
      // 1. Sync customer information
      const { customerId: updatedCustomerId } =
        await this.customersService.syncCustomerFromOrder({
          customerId: dto.customerId || order.customerId,
          sourcePlatformId: dto.sourcePlatformId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail,
        });

      // 2. Calculate totals (bỏ qua hàng tặng kèm)
      const subtotal =
        dto.items && dto.items.length > 0
          ? dto.items.reduce((sum, item) => {
              if (item.isGift) {
                return sum; // Không tính hàng tặng kèm vào subtotal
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

      // 3. Update order entity
      const orderUpdates: Partial<OrderEntity> = {
        subtotal,
        discount,
        shippingFee,
        tax,
        totalAmount,
        updatedBy: userId,
      };

      // Update customer phone if provided
      if (dto.customerPhone !== undefined) {
        orderUpdates.customerPhone = dto.customerPhone;
      }

      // Update customerId if changed
      if (updatedCustomerId !== order.customerId) {
        orderUpdates.customerId = updatedCustomerId;
      }

      // Update các field khác nếu có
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
            total: item.isGift ? 0 : item.quantity * item.price, // Total = 0 nếu là hàng tặng kèm
            imageUrl: item.imageUrl,
            sku: item.sku,
            productId: item.productId,
            isGift: item.isGift || false,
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

  /**
   * Lấy thống kê đơn hàng theo status
   * Tính tổng TẤT CẢ đơn hàng thỏa mãn filter (không phân trang)
   * Ví dụ: search "m" ra 300 items thì statistics sẽ hiển thị số liệu của 300 items đó
   * Sử dụng cùng filters như findAll để đảm bảo số liệu khớp
   */
  async getStatistics(
    userId: string,
    payload: GetOrderStatisticsDto,
  ): Promise<OrderStatisticsResponse> {
    const { search } = payload;

    const query = this.orderRepository
      .createQueryBuilder("order")
      .leftJoin("order.creator", "creator")
      .select("order.orderStatus", "status")
      .addSelect("COUNT(order.id)", "count")
      .groupBy("order.orderStatus");

    // Apply same search filter as findAll
    // Statistics tính tổng TẤT CẢ đơn hàng thỏa mãn filter, không phân trang
    if (search) {
      query.andWhere(
        "(CAST(order.orderNumber AS TEXT) LIKE :search OR order.externalOrderId LIKE :search OR creator.fullName LIKE :search)",
        { search: `%${search}%` },
      );
    }

    const results = await query.getRawMany<{ status: string; count: string }>();

    // Convert count from string to number and format response
    const statistics: OrderStatisticsItem[] = results.map((item) => ({
      status: item.status,
      count: parseInt(item.count, 10),
    }));

    // Calculate total - tổng tất cả đơn hàng thỏa mãn filter
    const total = statistics.reduce((sum, item) => sum + item.count, 0);

    return { statistics, total };
  }

  /**
   * Lấy dữ liệu dashboard cho đơn hàng
   * Bao gồm các số liệu cố định và trend data theo ngày
   */
  async getDashboard(
    userId: string,
    payload: GetOrderDashboardDto,
  ): Promise<OrderDashboardResponse> {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    const yesterdayEnd = new Date(yesterdayStart);
    yesterdayEnd.setHours(23, 59, 59, 999);

    // This week (Monday to today)
    const currentDay = now.getDay();
    const diff = currentDay === 0 ? -6 : 1 - currentDay;
    const thisWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0);
    const thisWeekEnd = new Date(now);

    // Previous week (Monday to Sunday)
    const previousWeekStart = new Date(thisWeekStart);
    previousWeekStart.setDate(previousWeekStart.getDate() - 7);
    const previousWeekEnd = new Date(thisWeekStart);
    previousWeekEnd.setDate(previousWeekEnd.getDate() - 1);
    previousWeekEnd.setHours(23, 59, 59, 999);

    // This month
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const thisMonthEnd = new Date(now);

    // Previous month
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    // Helper function to get statistics for a date range
    const getStatsForRange = async (start: Date, end: Date) => {
      const query = this.orderRepository
        .createQueryBuilder("order")
        .leftJoin("order.items", "items")
        .select("COUNT(DISTINCT order.id)", "orderCount")
        .addSelect("COALESCE(SUM(order.totalAmount), 0)", "totalAmount")
        .addSelect("COALESCE(SUM(items.quantity), 0)", "productCount")
        .where("order.createdAt >= :start", { start })
        .andWhere("order.createdAt <= :end", { end });

      const result = await query.getRawOne<{
        orderCount: string;
        totalAmount: string;
        productCount: string;
      }>();

      return {
        orderCount: parseInt(result?.orderCount || "0", 10),
        totalAmount: parseFloat(result?.totalAmount || "0"),
        productCount: parseInt(result?.productCount || "0", 10),
      };
    };

    // Get all statistics in parallel
    const [
      today,
      yesterday,
      thisWeek,
      previousWeek,
      thisMonth,
      previousMonth,
    ] = await Promise.all([
      getStatsForRange(todayStart, todayEnd),
      getStatsForRange(yesterdayStart, yesterdayEnd),
      getStatsForRange(thisWeekStart, thisWeekEnd),
      getStatsForRange(previousWeekStart, previousWeekEnd),
      getStatsForRange(thisMonthStart, thisMonthEnd),
      getStatsForRange(previousMonthStart, previousMonthEnd),
    ]);

    const summary: OrderDashboardData = {
      today,
      yesterday,
      thisWeek,
      previousWeek,
      thisMonth,
      previousMonth,
    };

    // Get trend data
    // Default to this week if no date range specified
    const trendStart = payload.fromDate
      ? new Date(payload.fromDate)
      : thisWeekStart;
    const trendEnd = payload.toDate
      ? new Date(payload.toDate)
      : thisWeekEnd;

    // Generate date range for trend
    const trendDates: Date[] = [];
    const cursor = new Date(trendStart);
    cursor.setHours(0, 0, 0, 0);
    const end = new Date(trendEnd);
    end.setHours(23, 59, 59, 999);

    while (cursor <= end) {
      trendDates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    // Get daily statistics
    const trendPromises = trendDates.map(async (date) => {
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const dayStats = await this.orderRepository
        .createQueryBuilder("order")
        .leftJoin("order.items", "items")
        .select("COUNT(DISTINCT order.id)", "orderCount")
        .addSelect("COALESCE(SUM(order.totalAmount), 0)", "totalAmount")
        .addSelect("COALESCE(SUM(items.quantity), 0)", "productCount")
        .where("order.createdAt >= :start", { start: dayStart })
        .andWhere("order.createdAt <= :end", { end: dayEnd })
        .getRawOne<{ orderCount: string; totalAmount: string; productCount: string }>();

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return {
        date: `${year}-${month}-${day}`,
        orderCount: parseInt(dayStats?.orderCount || "0", 10),
        totalAmount: parseFloat(dayStats?.totalAmount || "0"),
        productCount: parseInt(dayStats?.productCount || "0", 10),
      };
    });

    const trend = await Promise.all(trendPromises);

    return { summary, trend };
  }
}
