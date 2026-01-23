import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  buildPhoneVariantsFromList,
  formatPhoneToNewObject,
} from "src/common/helper/handle-phone-number.helper";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import {
  CustomerSource,
  CustomerStatus,
  CustomerType,
} from "src/shared/enums/customer.enums";
import {
  OrderStatus,
  ShipmentHistorySource,
  ShipmentStatus,
  ShippingMethod,
  ShippingProvider
} from "src/shared/enums/order.enums";
import {
  TelesalesActivityType,
  TelesalesTaskSourceType,
} from "src/shared/enums/telesales.enums";
import { mapOrDefault } from "src/shared/utils/map.util";
import { DataSource, EntityManager } from "typeorm";
import { SyncCustomerFromOrderUseCase } from "../../../customers/application/use-cases/sync-customer-from-order.usecase";
import {
  CustomerEntity,
  CustomerMetadata,
  CustomerSourceMetadata,
} from "../../../customers/domain/entities/customer.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesTaskLogEntity } from "../../../telesales/domain/entities/telesales-task-log.entity";
import { TelesalesTaskEntity } from "../../../telesales/domain/entities/telesales-task.entity";
import { OrderHistoryEntity } from "../../domain/entities/order-history.entity";
import { OrderItemEntity } from "../../domain/entities/order-item.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { CreateOrUpdateOrderDto } from "../dto/create-or-update-order.dto";
import {
  OrderHistoryAction,
  OrderHistoryLogMessage,
  formatHistoryMessage,
} from "../utils/order-history-log-messages.utils";
import {
  calculateOrderTotalsFromItems,
  calculateTotalWeight,
  canCreateOrUpdateShipment,
  mapItemDtoToEntityData,
  normalizeShippingAddress,
  validateCustomerInfoForShipment,
  validateShippingAddressForShipment,
} from "../utils/order.utils";
import { FindOrderByIdUseCase } from "./find-order-by-id.usecase";

/**
 * Use-case để tạo hoặc cập nhật đơn hàng
 * Nếu có orderId thì update, không có thì create
 * Merge logic từ CreateOrderUseCase và UpdateOrderUseCase
 */
@Injectable()
export class CreateOrUpdateOrderUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly syncCustomerFromOrderUseCase: SyncCustomerFromOrderUseCase,
    private readonly findOrderById: FindOrderByIdUseCase,
  ) { }

  async execute(
    userId: string,
    dto: CreateOrUpdateOrderDto,
  ): Promise<OrderEntity> {
    const isUpdate = !!dto.orderId;

    if (isUpdate) {
      return this.updateOrder(userId, dto);
    } else {
      return this.createOrder(userId, dto);
    }
  }

  /**
   * Create new order
   */
  private async createOrder(
    userId: string,
    dto: CreateOrUpdateOrderDto,
  ): Promise<OrderEntity> {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      const customerRepo = manager.getRepository(CustomerEntity);
      const logRepo = manager.getRepository(TelesalesTaskLogEntity);
      const configRepo = manager.getRepository(IntegrationConfigEntity);
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);
      const flowChannelRepo = manager.getRepository(TelesalesFlowAssignmentChannelEntity);

      // Chỉ tìm config nếu không phải INTERNAL và có configId
      let config: IntegrationConfigEntity | null = null;
      if (dto.shippingProvider !== ShippingProvider.INTERNAL && dto.configId) {
        config = await configRepo.findOne({ where: { id: dto.configId } });
        if (!config) {
          throw new NotFoundException(
            `Integration config with id ${dto.configId} not found`,
          );
        }
      }

      let task: TelesalesTaskEntity | null = null;
      if (dto.taskId) {
        task = await taskRepo.findOne({
          where: { id: dto.taskId },
        });
      }

      // Tìm flow từ channelId để lấy sourceCode (chỉ lấy flow đang active)
      let sourceOrderCode: string | undefined = undefined;
      const finalChannelId =
        dto.channelId &&
          typeof dto.channelId === "string" &&
          dto.channelId.trim() !== ""
          ? dto.channelId
          : null;
      if (finalChannelId) {
        const flowChannel = await flowChannelRepo
          .createQueryBuilder("fc")
          .leftJoinAndSelect("fc.flow", "flow")
          .where("fc.channelId = :channelId", { channelId: finalChannelId })
          .andWhere("flow.isActive = :isActive", { isActive: true })
          .select(["fc.id", "flow.sourceCode"])
          .getOne();

        if (flowChannel?.flow?.sourceCode) {
          sourceOrderCode = flowChannel.flow.sourceCode;
        }
      }

      // Normalize shipping address
      const shippingDestination = normalizeShippingAddress(
        dto.shippingAddress,
        dto.shippingAddressLine,
        dto.shippingProvinceId,
        dto.shippingDistrictId,
        dto.shippingWardId,
        dto.providerProvinceId,
        dto.providerDistrictId,
        dto.providerWardId,
        dto.shippingCountry,
      );

      // Prepare customer data
      const { customerId: finalCustomerId, updateData, isOldCustomer } =
        await this.prepareCustomerData(manager, dto, task, shippingDestination);

      // Update customer nếu có updateData
      if (finalCustomerId && updateData && Object.keys(updateData).length > 0) {
        await customerRepo.update(finalCustomerId, updateData);
      }

      const totals = calculateOrderTotalsFromItems(
        dto.items,
        dto.discount,
        dto.shippingFee,
        dto.tax,
      );

      const order = await orderRepo.save(
        orderRepo.create({
          orderType: dto.orderType,
          conversationId: dto.conversationId,
          sourcePlatformId: dto.sourcePlatformId,
          channelId: dto.channelId,
          customerId: finalCustomerId,
          customerPhone: dto.customerPhone,
          customerTaxCode: dto.customerTaxCode || null,
          disableGenerateInvoice: dto.disableGenerateInvoice || false,
          orderStatus: OrderStatus.NEW,
          subtotal: totals.subtotal,
          discount: totals.discount,
          shippingFee: totals.shippingFee,
          tax: totals.tax,
          totalAmount: totals.totalAmount,
          paymentStatus: dto.paymentStatus,
          paymentMethod: dto.paymentMethod,
          codAmount: dto.codAmount,
          paidAmount: dto.paidAmount,
          shippingAddressLine: shippingDestination?.addressLine,
          shippingProvinceId: shippingDestination?.provinceId,
          shippingDistrictId: shippingDestination?.districtId,
          shippingWardId: shippingDestination?.wardId,
          shippingCountry: shippingDestination?.country ?? "VN",
          totalWeight: calculateTotalWeight(dto.items) || 0,
          customerNote: dto.customerNote,
          internalNotes: dto.internalNotes && dto.internalNotes.length > 0 ? dto.internalNotes : [],
          createdBy: userId,
          assignedUserId: dto.assignedUserId || null,
          isOldCustomer: isOldCustomer,
          needCheck: true,
          sourceOrderCode: sourceOrderCode,
          isUrgent: dto.isUrgent || false,
        }),
      );

      const itemsToCreate = dto.items.map((item) => {
        return orderItemRepo.create(mapItemDtoToEntityData(item, order.id));
      });

      await orderItemRepo.save(itemsToCreate);

      // Ghi log tạo đơn hàng
      const orderWithNumber = await orderRepo.findOne({
        where: { id: order.id },
        select: ["id", "orderNumber"],
      });

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: order.id,
          action: OrderHistoryAction.CREATED,
          newStatus: order.orderStatus,
          description: orderWithNumber?.orderNumber
            ? formatHistoryMessage(
              OrderHistoryLogMessage.ORDER_CREATED_WITH_NUMBER,
              {
                orderNumber: orderWithNumber.orderNumber,
              },
            )
            : OrderHistoryLogMessage.ORDER_CREATED,
          changes: {
            orderType: order.orderType,
            customerId: finalCustomerId,
            itemsCount: dto.items.length,
            totalAmount: totals.totalAmount,
            paymentMethod: dto.paymentMethod,
            paymentStatus: dto.paymentStatus,
          },
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        }),
      );

      // Tạo order-shipment nếu có các field cần thiết
      if (
        canCreateOrUpdateShipment(
          dto.shippingProvider,
          dto.configId,
          shippingDestination,
          dto.shipmentItems,
        )
      ) {
        await this.createShipmentForOrder(
          manager,
          order.id,
          userId,
          dto,
          shippingDestination!,
          config,
          { totalAmount: totals.totalAmount }
        );
      }

      if (dto.taskId) {
        const task = await taskRepo.findOne({ where: { id: dto.taskId } });
        if (task) {
          // Chỉ set orderCreatedAt nếu chưa có (chỉ set 1 lần khi tạo đơn)
          const updateData: Partial<TelesalesTaskEntity> = {
            orderId: order.id,
            customerId: finalCustomerId || undefined,
          };

          // Chỉ set orderCreatedAt nếu chưa có giá trị
          if (!task.orderCreatedAt) {
            updateData.orderCreatedAt = new Date();
          }

          await taskRepo.update(dto.taskId, updateData);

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

      const createdOrder = await orderRepo
        .createQueryBuilder("order")
        .leftJoinAndSelect("order.customer", "customer")
        .leftJoinAndSelect("order.items", "items")
        .leftJoin("order.creator", "creator")
        .addSelect(["creator.id", "creator.fullName"])
        .leftJoin("order.updater", "updater")
        .addSelect(["updater.id", "updater.fullName"])
        .leftJoin("order.assignedUser", "assignedUser")
        .addSelect(["assignedUser.id", "assignedUser.fullName"])
        .leftJoinAndSelect("order.currentShipment", "currentShipment")
        .where("order.id = :id", { id: order.id })
        .getOne();

      if (!createdOrder) {
        throw new Error(`Order with id ${order.id} not found after creation`);
      }

      return createdOrder;
    });
  }

  /**
   * Update existing order
   */
  private async updateOrder(
    userId: string,
    dto: CreateOrUpdateOrderDto,
  ): Promise<OrderEntity> {
    const orderCheck = await this.findOrderById.execute(dto.orderId!);
    if (!orderCheck) {
      throw new NotFoundException(`Order with id ${dto.orderId} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const configRepo = manager.getRepository(IntegrationConfigEntity);
      const orderHistoryRepo = manager.getRepository(OrderHistoryEntity);

      // Chỉ tìm config nếu không phải INTERNAL và có configId
      let config: IntegrationConfigEntity | null = null;
      if (dto.shippingProvider !== ShippingProvider.INTERNAL && dto.configId) {
        config = await configRepo.findOne({ where: { id: dto.configId } });
        if (!config) {
          throw new NotFoundException(
            `Integration config with id ${dto.configId} not found`,
          );
        }
      }

      const order = await orderRepo
        .createQueryBuilder("order")
        .leftJoinAndSelect("order.customer", "customer")
        .leftJoinAndSelect("order.items", "items")
        .leftJoin("order.creator", "creator")
        .addSelect(["creator.id", "creator.fullName"])
        .leftJoin("order.updater", "updater")
        .addSelect(["updater.id", "updater.fullName"])
        .leftJoin("order.assignedUser", "assignedUser")
        .addSelect(["assignedUser.id", "assignedUser.fullName"])
        .where("order.id = :id", { id: dto.orderId })
        .getOne();

      if (!order) {
        throw new NotFoundException(`Order with id ${dto.orderId} not found`);
      }

      // Normalize shipping address
      const shippingDestination = normalizeShippingAddress(
        dto.shippingAddress,
        dto.shippingAddressLine,
        dto.shippingProvinceId,
        dto.shippingDistrictId,
        dto.shippingWardId,
        dto.providerProvinceId,
        dto.providerDistrictId,
        dto.providerWardId,
        dto.shippingCountry,
      );

      const { customerId: updatedCustomerId } =
        await this.syncCustomerFromOrderUseCase.execute({
          customerId: dto.customerId || order.customerId,
          sourcePlatformId: dto.sourcePlatformId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail,
        });

      const orderUpdates: Partial<OrderEntity> = {
        updatedBy: userId,
      };

      // Chỉ tính totals khi có items
      const totals = calculateOrderTotalsFromItems(
        dto.items,
        dto.discount,
        dto.shippingFee,
        dto.tax,
      );

      if (dto.items && dto.items.length > 0) {
        orderUpdates.subtotal = totals.subtotal;
        orderUpdates.discount = totals.discount;
        orderUpdates.shippingFee = totals.shippingFee;
        orderUpdates.tax = totals.tax;
        orderUpdates.totalAmount = totals.totalAmount;
      }

      if (dto.customerPhone !== undefined)
        orderUpdates.customerPhone = dto.customerPhone;
      if (dto.customerTaxCode !== undefined)
        orderUpdates.customerTaxCode = dto.customerTaxCode || null;
      if (dto.disableGenerateInvoice !== undefined)
        orderUpdates.disableGenerateInvoice = dto.disableGenerateInvoice;
      if (updatedCustomerId !== order.customerId)
        orderUpdates.customerId = updatedCustomerId;
      if (dto.orderStatus !== undefined)
        orderUpdates.orderStatus = dto.orderStatus;
      if (dto.cancelReason !== undefined)
        orderUpdates.cancelReason = dto.cancelReason;
      if (dto.channelId !== undefined) orderUpdates.channelId = dto.channelId;
      if (dto.paymentStatus !== undefined)
        orderUpdates.paymentStatus = dto.paymentStatus;
      if (dto.paymentMethod !== undefined)
        orderUpdates.paymentMethod = dto.paymentMethod;
      if (dto.paidAmount !== undefined)
        orderUpdates.paidAmount = dto.paidAmount;
      if (shippingDestination?.addressLine !== undefined)
        orderUpdates.shippingAddressLine = shippingDestination?.addressLine;
      if (shippingDestination?.provinceId !== undefined)
        orderUpdates.shippingProvinceId = shippingDestination?.provinceId;
      if (shippingDestination?.districtId !== undefined)
        orderUpdates.shippingDistrictId = shippingDestination?.districtId;
      if (shippingDestination?.wardId !== undefined)
        orderUpdates.shippingWardId = shippingDestination?.wardId;
      if (shippingDestination?.country !== undefined)
        orderUpdates.shippingCountry = shippingDestination?.country ?? "VN";
      if (dto.customerNote !== undefined)
        orderUpdates.customerNote = dto.customerNote;
      if (dto.assignedUserId !== undefined)
        orderUpdates.assignedUserId = dto.assignedUserId || null;
      if (dto.isUrgent !== undefined)
        orderUpdates.isUrgent = dto.isUrgent;
      if (dto.codAmount !== undefined)
        orderUpdates.codAmount = dto.codAmount;

      const totalWeight = calculateTotalWeight(dto.items) || 0;
      if (totalWeight !== undefined) {
        orderUpdates.totalWeight = totalWeight;
      }

      await orderRepo.update(dto.orderId!, orderUpdates);

      // Lưu mapping productId -> orderItemId mới để link shipment items
      const productIdToOrderItemIdMap: Map<string, string> = new Map();

      if (dto.items && dto.items.length > 0) {
        await orderItemRepo.delete({ orderId: dto.orderId! });

        // Build array của existing items để match theo index
        const existingItems =
          order.items && Array.isArray(order.items) ? order.items : [];

        const itemsToCreate = dto.items.map((item, index) => {
          // Match existing item theo index để preserve wlh nếu không được cung cấp mới
          const existingItem = existingItems[index] || null;

          return orderItemRepo.create(
            mapItemDtoToEntityData(item, dto.orderId!, existingItem),
          );
        });

        const savedItems = await orderItemRepo.save(itemsToCreate);

        // Tạo map productId -> orderItemId mới để link shipment items
        savedItems.forEach((savedItem) => {
          if (savedItem.productId) {
            productIdToOrderItemIdMap.set(savedItem.productId, savedItem.id);
          }
        });
      }

      // Xử lý order-shipment: update hoặc tạo mới nếu có các field cần thiết
      if (
        canCreateOrUpdateShipment(
          dto.shippingProvider,
          dto.configId,
          shippingDestination,
          dto.shipmentItems,
        )
      ) {
        await this.updateOrCreateShipmentForOrder(
          manager,
          dto.orderId!,
          userId,
          dto,
          shippingDestination!,
          config,
          productIdToOrderItemIdMap,
          { totalAmount: totals.totalAmount },
        );
      }

      const updatedOrder = await this.findOrderById.execute(dto.orderId!);
      if (!updatedOrder) {
        throw new NotFoundException(
          `Order with id ${dto.orderId} not found after update`,
        );
      }

      // Ghi log cập nhật đơn hàng
      const orderWithNumber = await orderRepo.findOne({
        where: { id: dto.orderId },
        select: ["id", "orderNumber", "orderStatus"],
      });

      // Xác định các thay đổi để ghi log chi tiết
      const changes: Record<string, any> = {};
      if (dto.items && dto.items.length > 0) {
        changes.itemsCount = dto.items.length;
      }
      if (dto.customerId !== undefined && dto.customerId !== order.customerId) {
        changes.customerId = dto.customerId;
      }
      const finalOrderStatus =
        dto.orderStatus !== undefined ? dto.orderStatus : order.orderStatus;
      if (
        dto.orderStatus !== undefined &&
        dto.orderStatus !== order.orderStatus
      ) {
        changes.orderStatus = dto.orderStatus;
      }
      if (
        dto.paymentStatus !== undefined &&
        dto.paymentStatus !== order.paymentStatus
      ) {
        changes.paymentStatus = dto.paymentStatus;
      }
      if (
        dto.paymentMethod !== undefined &&
        dto.paymentMethod !== order.paymentMethod
      ) {
        changes.paymentMethod = dto.paymentMethod;
      }

      await orderHistoryRepo.save(
        orderHistoryRepo.create({
          orderId: dto.orderId!,
          action: OrderHistoryAction.UPDATED,
          oldStatus: order.orderStatus,
          newStatus: finalOrderStatus,
          description: orderWithNumber?.orderNumber
            ? formatHistoryMessage(
              OrderHistoryLogMessage.ORDER_UPDATED_WITH_NUMBER,
              {
                orderNumber: orderWithNumber.orderNumber,
              },
            )
            : OrderHistoryLogMessage.ORDER_UPDATED,
          changes,
          changedBy: userId,
          source: ShipmentHistorySource.INTERNAL,
        }),
      );

      return updatedOrder;
    });
  }

  /**
   * Create shipment for order (used in create order)
   */
  private async createShipmentForOrder(
    manager: EntityManager,
    orderId: string,
    userId: string,
    dto: CreateOrUpdateOrderDto,
    shippingDestination: NonNullable<ReturnType<typeof normalizeShippingAddress>>,
    config: IntegrationConfigEntity | null,
    metadata: { totalAmount: number },
  ): Promise<void> {
    const shipmentRepo = manager.getRepository(OrderShipmentEntity);
    const shipmentItemRepo = manager.getRepository(OrderShipmentItemEntity);
    const orderRepo = manager.getRepository(OrderEntity);

    if (!dto.shipmentItems) {
      throw new BadRequestException("Missing required shipment data");
    }

    // Validate thông tin khách hàng
    try {
      validateCustomerInfoForShipment(
        dto.customerName,
        dto.customerPhone,
        shippingDestination.addressLine,
      );
    } catch (error: any) {
      throw new BadRequestException(
        `Invalid customer info for shipment: ${error.message}`,
      );
    }

    // Validate địa chỉ giao hàng
    try {
      validateShippingAddressForShipment(shippingDestination);
    } catch (error: any) {
      throw new BadRequestException(
        `Invalid shipping address for shipment: ${error.message}`,
      );
    }

    const createdShipment = await shipmentRepo.save(
      shipmentRepo.create({
        orderId: orderId,
        trackingNumber: undefined,
        shippingProvider: dto.shippingProvider,
        shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
        status: ShipmentStatus.DRAFT,
        customer: {
          name: dto.customerName,
          phone: dto.customerPhone,
          address: shippingDestination.addressLine,
          provinceId: shippingDestination.provinceId,
          districtId: shippingDestination.districtId,
          wardId: shippingDestination.wardId,
          providerProvinceId: shippingDestination.providerProvinceId,
          providerDistrictId: shippingDestination.providerDistrictId,
          providerWardId: shippingDestination.providerWardId,
        },
        pick: {
          name: dto.pickName,
          phone: dto.pickPhone,
          address: dto.pickAddress,
          provinceId: dto.pickProvinceId,
          districtId: dto.pickDistrictId,
          wardId: dto.pickWardId,
          providerProvinceId: dto.pickProviderProvinceId,
          providerDistrictId: dto.pickProviderDistrictId,
          providerWardId: dto.pickProviderWardId,
        },
        metadata: {
          configId: config?.id || undefined,
          configName: config?.name || undefined,
          shopId: dto.shopId,
        },
        codAmount: metadata.totalAmount,
        createdBy: userId,
        needCheck: true,
      }),
    );

    // Tạo shipment items
    const shipmentItemsToCreate = dto.shipmentItems.map((item) => {
      return shipmentItemRepo.create({
        shipmentId: createdShipment.id,
        orderItemId: item.orderItemId || null,
        title: item.title,
        subtitle: item.subtitle,
        quantity: item.quantity,
        price: item.price,
        weight: item.weight || 0,
        length: item.length || 0,
        width: item.width || 0,
        height: item.height || 0,
        sku: item.sku,
        productId: item.productId,
        variantId: item.variantId,
      });
    });

    await shipmentItemRepo.save(shipmentItemsToCreate);

    // Link shipment vào order
    await orderRepo.update(orderId, {
      currentShipmentId: createdShipment.id,
      lastShipmentId: createdShipment.id,
    });
  }

  /**
   * Update or create shipment for order (used in update order)
   */
  private async updateOrCreateShipmentForOrder(
    manager: EntityManager,
    orderId: string,
    userId: string,
    dto: CreateOrUpdateOrderDto,
    shippingDestination: NonNullable<
      ReturnType<typeof normalizeShippingAddress>
    >,
    config: IntegrationConfigEntity | null,
    productIdToOrderItemIdMap: Map<string, string>,
    metadata: { totalAmount: number },
  ): Promise<void> {
    const shipmentRepo = manager.getRepository(OrderShipmentEntity);
    const shipmentItemRepo = manager.getRepository(OrderShipmentItemEntity);
    const orderRepo = manager.getRepository(OrderEntity);

    if (!dto.shipmentItems) {
      throw new BadRequestException("Missing required shipment data");
    }

    // Validate thông tin khách hàng
    try {
      validateCustomerInfoForShipment(
        dto.customerName,
        dto.customerPhone,
        shippingDestination.addressLine,
      );
    } catch (error: any) {
      throw new BadRequestException(
        `Invalid customer info for shipment: ${error.message}`,
      );
    }

    // Validate địa chỉ giao hàng
    try {
      validateShippingAddressForShipment(shippingDestination);
    } catch (error: any) {
      throw new BadRequestException(
        `Invalid shipping address for shipment: ${error.message}`,
      );
    }

    // Tìm shipment hiện có của order
    const existingShipment = await shipmentRepo.findOne({
      where: { orderId: orderId },
      order: { createdAt: "DESC" },
    });

    if (existingShipment) {
      // Update shipment hiện có
      await shipmentRepo.update(existingShipment.id, {
        shippingProvider: dto.shippingProvider,
        shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
        customer: {
          name: dto.customerName,
          phone: dto.customerPhone,
          address: shippingDestination.addressLine,
          provinceId: shippingDestination.provinceId,
          districtId: shippingDestination.districtId,
          wardId: shippingDestination.wardId,
          providerProvinceId: shippingDestination.providerProvinceId,
          providerDistrictId: shippingDestination.providerDistrictId,
          providerWardId: shippingDestination.providerWardId,
        },
        pick: {
          name: dto.pickName,
          phone: dto.pickPhone,
          address: dto.pickAddress,
          provinceId: dto.pickProvinceId,
          districtId: dto.pickDistrictId,
          wardId: dto.pickWardId,
          providerProvinceId: dto.pickProviderProvinceId,
          providerDistrictId: dto.pickProviderDistrictId,
          providerWardId: dto.pickProviderWardId,
        },
        metadata: {
          configId: config?.id || undefined,
          configName: config?.name || undefined,
          shopId: dto.shopId,
        },
        codAmount: metadata.totalAmount,
        needCheck: true,
      });

      // Xóa shipment items cũ và tạo mới
      await shipmentItemRepo.delete({ shipmentId: existingShipment.id });

      // Load order items để map subtitle
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const orderItems = await orderItemRepo.find({
        where: { orderId },
        select: ["id", "title", "subtitle"],
      });
      const orderItemMap = new Map(orderItems.map((oi) => [oi.id, oi]));

      const shipmentItemsToCreate = dto.shipmentItems.map((item) => {
        // Map orderItemId mới từ productId nếu có
        const newOrderItemId = item.productId
          ? productIdToOrderItemIdMap.get(item.productId) || null
          : null;

        // Map subtitle từ order item nếu có orderItemId
        const orderItem = newOrderItemId ? orderItemMap.get(newOrderItemId) : null;
        const subtitle = mapOrDefault(item.subtitle, orderItem?.subtitle || "");

        // Combine title + subtitle cho title của shipment item
        const combinedTitle = subtitle && subtitle.trim() !== "" ? `${item.title} - ${subtitle}` : item.title;

        return shipmentItemRepo.create({
          shipmentId: existingShipment.id,
          orderItemId: newOrderItemId,
          title: combinedTitle,
          subtitle: subtitle,
          quantity: item.quantity,
          price: item.price,
          weight: item.weight || 0,
          length: item.length || 0,
          width: item.width || 0,
          height: item.height || 0,
          sku: item.sku,
          productId: item.productId,
          variantId: item.variantId,
        });
      });

      await shipmentItemRepo.save(shipmentItemsToCreate);

      // Link shipment vào order
      await orderRepo.update(orderId, {
        currentShipmentId: existingShipment.id,
        lastShipmentId: existingShipment.id,
      });
    } else {
      // Tạo shipment mới (tương tự create-order)
      const createdShipment = await shipmentRepo.save(
        shipmentRepo.create({
          orderId: orderId,
          shippingProvider: dto.shippingProvider,
          shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
          status: ShipmentStatus.DRAFT,
          customer: {
            name: dto.customerName,
            phone: dto.customerPhone,
            address: shippingDestination.addressLine,
            provinceId: shippingDestination.provinceId,
            districtId: shippingDestination.districtId,
            wardId: shippingDestination.wardId,
            providerProvinceId: shippingDestination.providerProvinceId,
            providerDistrictId: shippingDestination.providerDistrictId,
            providerWardId: shippingDestination.providerWardId,
          },
          pick: {
            name: dto.pickName,
            phone: dto.pickPhone,
            address: dto.pickAddress,
            provinceId: dto.pickProvinceId,
            districtId: dto.pickDistrictId,
            wardId: dto.pickWardId,
            providerProvinceId: dto.pickProviderProvinceId,
            providerDistrictId: dto.pickProviderDistrictId,
            providerWardId: dto.pickProviderWardId,
          },
          metadata: {
            configId: config?.id || undefined,
            configName: config?.name || undefined,
            shopId: dto.shopId,
          },
          createdBy: userId,
          needCheck: true,
        }),
      );

      // Load order items để map subtitle
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const orderItems = await orderItemRepo.find({
        where: { orderId },
        select: ["id", "title", "subtitle"],
      });
      const orderItemMap = new Map(orderItems.map((oi) => [oi.id, oi]));

      // Tạo shipment items
      const shipmentItemsToCreate = dto.shipmentItems.map((item) => {
        // Map orderItemId mới từ productId nếu có
        const newOrderItemId = item.productId
          ? productIdToOrderItemIdMap.get(item.productId) || null
          : null;

        // Map subtitle từ order item nếu có orderItemId
        const orderItem = newOrderItemId ? orderItemMap.get(newOrderItemId) : null;
        const subtitle = mapOrDefault(item.subtitle, orderItem?.subtitle || "");

        // Combine title + subtitle cho title của shipment item
        const combinedTitle = subtitle && subtitle.trim() !== "" ? `${item.title} - ${subtitle}` : item.title;

        return shipmentItemRepo.create({
          shipmentId: createdShipment.id,
          orderItemId: newOrderItemId,
          title: combinedTitle,
          subtitle: subtitle,
          quantity: item.quantity,
          price: item.price,
          weight: item.weight || 0,
          length: item.length || 0,
          width: item.width || 0,
          height: item.height || 0,
          sku: item.sku,
          productId: item.productId,
          variantId: item.variantId,
        });
      });

      await shipmentItemRepo.save(shipmentItemsToCreate);

      // Link shipment vào order
      await orderRepo.update(orderId, {
        currentShipmentId: createdShipment.id,
        lastShipmentId: createdShipment.id,
      });
    }
  }

  /**
   * Map task source to customer source
   */
  private mapTaskSourceToCustomerSource(
    sourceType?: TelesalesTaskSourceType,
  ): CustomerSource {
    if (!sourceType) {
      return CustomerSource.MANUAL;
    }

    switch (sourceType) {
      case TelesalesTaskSourceType.FACEBOOK_PAGE:
      case TelesalesTaskSourceType.FACEBOOK_POST:
        return CustomerSource.FACEBOOK;
      case TelesalesTaskSourceType.LADI_PAGE:
        return CustomerSource.WEBSITE;
      case TelesalesTaskSourceType.HOTLINE:
        return CustomerSource.MANUAL;
      default:
        return CustomerSource.MANUAL;
    }
  }

  /**
   * Merge phones
   */
  private mergePhones(
    existingPhones:
      | Array<{ international: string; national: string }>
      | undefined
      | null,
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
   * Merge customer metadata
   */
  private mergeCustomerMetadata(
    existingMetadata: CustomerMetadata | undefined | null,
    sourceMetadata: {
      providerId?: string;
      channelId?: string;
      conversationId?: string;
      psid?: string;
      phones?: Array<{ international?: string; national?: string }>;
    },
  ): CustomerMetadata {
    const existingSources = existingMetadata?.sources || [];
    const newSources: CustomerSourceMetadata[] = [];

    const providerId = sourceMetadata?.providerId;
    const channelId = sourceMetadata?.channelId;
    const conversationId = sourceMetadata?.conversationId;
    const psid = sourceMetadata?.psid;

    if (providerId && conversationId && psid) {
      const newSource: CustomerSourceMetadata = {
        providerId: String(providerId),
        conversationId: String(conversationId),
        psid: String(psid),
      };

      if (channelId) {
        newSource.channelId = String(channelId);
      }

      if (sourceMetadata.phones) {
        if (Array.isArray(sourceMetadata.phones)) {
          newSource.phones = sourceMetadata.phones.map((p: any) => ({
            international: p.international || p.internationalNumber || "",
            national: p.national || p.nationalNumber || p.formattedNumber || "",
          }));
        }
      }

      const sourceExists = existingSources.some(
        (s) =>
          s.providerId === newSource.providerId && s.psid === newSource.psid,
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
   * Prepare customer data
   */
  private async prepareCustomerData(
    manager: EntityManager,
    dto: CreateOrUpdateOrderDto,
    task: TelesalesTaskEntity | null,
    shippingDestination: {
      addressLine?: string;
      provinceId?: string;
      districtId?: string;
      wardId?: string;
      country: string;
    } | null,
  ): Promise<{
    customerId: string | null;
    updateData: Partial<CustomerEntity> | null;
    isOldCustomer: boolean;
  }> {
    const customerRepo = manager.getRepository(CustomerEntity);
    let finalCustomerId: string | null = null;
    let updateData: Partial<CustomerEntity> | null = null;
    let isOldCustomer = false;

    if (dto.customerId) {
      const existingCustomer = await customerRepo.findOne({
        where: { id: dto.customerId },
      });

      if (existingCustomer) {
        finalCustomerId = dto.customerId;
        updateData = {};
        // Customer đã tồn tại trong database → khách cũ
        isOldCustomer = true;

        if (dto.customerName && dto.customerName !== existingCustomer.name) {
          updateData.name = dto.customerName;
        }
        if (dto.customerEmail && dto.customerEmail !== existingCustomer.email) {
          updateData.email = dto.customerEmail;
        }
        if (dto.customerPhone) {
          const phoneObject = formatPhoneToNewObject(dto.customerPhone);
          updateData.phones = this.mergePhones(existingCustomer.phones, [
            phoneObject,
          ]);
        }

        // Merge customer metadata từ task hoặc từ DTO
        const sourceMetadata: {
          providerId?: string;
          channelId?: string;
          conversationId?: string;
          psid?: string;
          phones?: Array<{ international?: string; national?: string }>;
        } = {};

        if (task?.metadata) {
          sourceMetadata.providerId = task.metadata.providerId ?? undefined;
          sourceMetadata.channelId =
            task.metadata.channelId ?? dto.channelId ?? undefined;
          sourceMetadata.conversationId =
            task.metadata.conversationId ?? undefined;
          sourceMetadata.psid = task.metadata.psid ?? undefined;
        } else {
          sourceMetadata.providerId = dto.providerId;
          sourceMetadata.channelId = dto.channelId;
          sourceMetadata.conversationId = dto.conversationId;
          sourceMetadata.psid = dto.sourcePlatformId;
        }

        if (
          sourceMetadata.providerId ||
          sourceMetadata.conversationId ||
          sourceMetadata.psid
        ) {
          updateData.metadata = this.mergeCustomerMetadata(
            existingCustomer.metadata,
            sourceMetadata,
          );
        }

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
      }
    } else if (!finalCustomerId && dto.customerPhone && dto.customerName) {
      const phoneVariants = buildPhoneVariantsFromList([dto.customerPhone]);
      let phones = phoneVariants.map((p) => ({
        international: p.international,
        national: p.national,
      }));

      if (task?.phones && Array.isArray(task.phones)) {
        const taskPhones = task.phones.map((p) => ({
          international: p.international || "",
          national: p.national || "",
        }));
        phones = this.mergePhones(phones, taskPhones);
      }

      // Build customer metadata từ task hoặc từ DTO
      const sourceMetadata: {
        providerId?: string;
        channelId?: string;
        conversationId?: string;
        psid?: string;
        phones?: Array<{ international?: string; national?: string }>;
      } = {};

      if (task?.metadata) {
        sourceMetadata.providerId = task.metadata.providerId ?? undefined;
        sourceMetadata.channelId =
          task.metadata.channelId ?? dto.channelId ?? undefined;
        sourceMetadata.conversationId =
          task.metadata.conversationId ?? undefined;
        sourceMetadata.psid = task.metadata.psid ?? undefined;
      } else {
        sourceMetadata.providerId = dto.providerId;
        sourceMetadata.channelId = dto.channelId;
        sourceMetadata.conversationId = dto.conversationId;
        sourceMetadata.psid = dto.sourcePlatformId;
      }

      let metadata: CustomerMetadata | undefined = undefined;
      if (
        sourceMetadata.providerId ||
        sourceMetadata.conversationId ||
        sourceMetadata.psid
      ) {
        metadata = this.mergeCustomerMetadata(null, sourceMetadata);
      }

      const source = task?.sourceType
        ? this.mapTaskSourceToCustomerSource(task.sourceType)
        : CustomerSource.MANUAL;

      let addresses:
        | Array<{
          address?: string;
          provinceId?: string;
          districtId?: string;
          wardId?: string;
          country?: string;
          isDefault?: boolean;
        }>
        | undefined = undefined;

      if (shippingDestination) {
        addresses = [
          {
            address: shippingDestination.addressLine,
            provinceId: shippingDestination.provinceId,
            districtId: shippingDestination.districtId,
            wardId: shippingDestination.wardId,
            country: shippingDestination.country,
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
          type: CustomerType.INDIVIDUAL,
          status: CustomerStatus.ACTIVE,
          metadata: metadata,
        }),
      );

      finalCustomerId = newCustomer.id;
      // Customer mới được tạo → khách mới
      isOldCustomer = false;
    }

    return { customerId: finalCustomerId, updateData, isOldCustomer };
  }
}
