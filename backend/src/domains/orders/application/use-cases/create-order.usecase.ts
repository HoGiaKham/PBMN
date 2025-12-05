import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource, EntityManager } from "typeorm";
import { OrderEntity } from "../../domain/entities/order.entity";
import { OrderItemEntity } from "../../domain/entities/order-item.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { TelesalesTaskEntity } from "../../../telesales/domain/entities/telesales-task.entity";
import { TelesalesTaskLogEntity } from "../../../telesales/domain/entities/telesales-task-log.entity";
import { CustomerEntity } from "../../../customers/entities/customer.entity";
import { CreateOrderDto } from "../dto/create-order.dto";
import { OrderStatus, OrderType, ShipmentStatus, ShippingMethod } from "src/shared/enums/order.enums";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { CustomerSource, CustomerType, CustomerStatus } from "src/shared/enums/customer.enums";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { buildPhoneVariantsFromList, formatPhoneToNewObject } from "src/common/helper/handle-phone-number.helper";
import { CustomerMetadata, CustomerSourceMetadata } from "../../../customers/entities/customer.entity";

@Injectable()
export class CreateOrderUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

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
        (s) => s.providerId === newSource.providerId && s.psid === newSource.psid,
      );

      if (!sourceExists) {
        newSources.push(newSource);
      }
    }

    return {
      sources: [...existingSources, ...newSources],
    };
  }


  private calculateTotalWeight(items: CreateOrderDto["items"]): number {
    if (!items || items.length === 0) {
      return 0;
    }

    return items.reduce((sum, item) => {
      const itemWeight = typeof item.weight === "number" ? item.weight : 0;
      return sum + itemWeight * (item.quantity || 0);
    }, 0);
  }

  /**
   * Prepare customer data - tách logic customer ra function riêng
   * Trả về customerId và updateData để update trong transaction
   */
  private async prepareCustomerData(
    manager: EntityManager,
    dto: CreateOrderDto,
    task: TelesalesTaskEntity | null,
    shippingDestination: {
      addressLine?: string;
      provinceId?: string;
      districtId?: string;
      wardId?: string;
      country: string;
    } | null,
  ): Promise<{ customerId: string | null; updateData: Partial<CustomerEntity> | null }> {
    const customerRepo = manager.getRepository(CustomerEntity);
    let finalCustomerId: string | null = null;
    let updateData: Partial<CustomerEntity> | null = null;

    if (dto.customerId) {
      const existingCustomer = await customerRepo.findOne({
        where: { id: dto.customerId },
      });

      if (existingCustomer) {
        finalCustomerId = dto.customerId;
        updateData = {};
        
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
          sourceMetadata.channelId = task.metadata.channelId ?? dto.channelId ?? undefined;
          sourceMetadata.conversationId = task.metadata.conversationId ?? undefined;
          sourceMetadata.psid = task.metadata.psid ?? undefined;
        } else {
          sourceMetadata.providerId = dto.providerId;
          sourceMetadata.channelId = dto.channelId;
          sourceMetadata.conversationId = dto.conversationId;
          sourceMetadata.psid = dto.sourcePlatformId;
        }

        if (sourceMetadata.providerId || sourceMetadata.conversationId || sourceMetadata.psid) {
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
        sourceMetadata.channelId = task.metadata.channelId ?? dto.channelId ?? undefined;
        sourceMetadata.conversationId = task.metadata.conversationId ?? undefined;
        sourceMetadata.psid = task.metadata.psid ?? undefined;
      } else {
        sourceMetadata.providerId = dto.providerId;
        sourceMetadata.channelId = dto.channelId;
        sourceMetadata.conversationId = dto.conversationId;
        sourceMetadata.psid = dto.sourcePlatformId;
      }

      let metadata: CustomerMetadata | undefined = undefined;
      if (sourceMetadata.providerId || sourceMetadata.conversationId || sourceMetadata.psid) {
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
    }

    return { customerId: finalCustomerId, updateData };
  }

  async execute(userId: string, dto: CreateOrderDto): Promise<OrderEntity> {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const shipmentItemRepo = manager.getRepository(OrderShipmentItemEntity);
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      const customerRepo = manager.getRepository(CustomerEntity);
      const logRepo = manager.getRepository(TelesalesTaskLogEntity);

      let task: TelesalesTaskEntity | null = null;
      if (dto.taskId) {
        task = await taskRepo.findOne({
          where: { id: dto.taskId },
        });
      }

      // Normalize shipping address từ shippingAddress object hoặc từ các field riêng lẻ
      const shippingDestination = dto.shippingAddress
        ? {
          addressLine: dto.shippingAddress.address,
          provinceId: dto.shippingAddress.provinceId,
          districtId: dto.shippingAddress.districtId,
          wardId: dto.shippingAddress.wardId,
          country: dto.shippingAddress.country || "VN",
        }
        : dto.shippingAddressLine || dto.shippingProvinceId || dto.shippingDistrictId || dto.shippingWardId
          ? {
            addressLine: dto.shippingAddressLine,
            provinceId: dto.shippingProvinceId,
            districtId: dto.shippingDistrictId,
            wardId: dto.shippingWardId,
            country: dto.shippingCountry || "VN",
          }
          : null;

      // Prepare customer data
      const { customerId: finalCustomerId, updateData } = await this.prepareCustomerData(
        manager,
        dto,
        task,
        shippingDestination,
      );

      // Update customer nếu có updateData
      if (finalCustomerId && updateData && Object.keys(updateData).length > 0) {
        await customerRepo.update(finalCustomerId, updateData);
      }

      const subtotal = dto.items.reduce((sum, item) => {
        if (item.isGift) {
          return sum;
        }
        return sum + item.quantity * item.price;
      }, 0);

      const discount = dto.discount || 0;
      const shippingFee = dto.freeShipping ? 0 : dto.shippingFee || 0;
      const tax = dto.tax || 0;
      const totalAmount = subtotal - discount + shippingFee + tax;

      const order = await orderRepo.save(
        orderRepo.create({
          orderType: dto.orderType || OrderType.INBOX,
          conversationId: dto.conversationId,
          sourcePlatformId: dto.sourcePlatformId,
          channelId: dto.channelId,
          customerId: finalCustomerId,
          customerPhone: dto.customerPhone,
          orderStatus: OrderStatus.NEW,
          subtotal,
          discount,
          shippingFee,
          tax,
          totalAmount,
          paymentStatus: dto.paymentStatus,
          paymentMethod: dto.paymentMethod,
          shippingAddressLine: shippingDestination?.addressLine,
          shippingProvinceId: shippingDestination?.provinceId,
          shippingDistrictId: shippingDestination?.districtId,
          shippingWardId: shippingDestination?.wardId,
          shippingCountry: shippingDestination?.country ?? "VN",
          totalWeight: this.calculateTotalWeight(dto.items),
          statusTimeline: {
            statusUpdatedAt: new Date(),
          },
          notes: dto.notes,
          customerNote: dto.customerNote,
          createdBy: userId,
        }),
      );

      const normalizeDimension = (value?: number | null): number => {
        if (typeof value === "number" && !Number.isNaN(value)) {
          return value;
        }
        return 0;
      };

      const itemsToCreate = dto.items.map((item) => {
        return orderItemRepo.create({
          orderId: order.id,
          title: item.title,
          subtitle: item.subtitle,
          quantity: item.quantity,
          price: item.price,
          total: item.isGift ? 0 : item.quantity * item.price,
          imageUrl: item.imageUrl,
          sku: item.sku,
          productId: item.productId,
          isGift: item.isGift || false,
          weight: normalizeDimension(item.weight),
          length: normalizeDimension(item.length),
          width: normalizeDimension(item.width),
          height: normalizeDimension(item.height),
        });
      });

      await orderItemRepo.save(itemsToCreate);

      // Tạo order-shipment nếu có các field cần thiết
      if (
        dto.shippingProvider &&
        dto.configId &&
        shippingDestination &&
        dto.shipmentItems &&
        dto.shipmentItems.length > 0
      ) {
        // Tạo tracking number tạm thời (sẽ được cập nhật khi gọi API shipping provider)
        // Format: ddmmyyhhmmss
        const now = new Date();
        const formattedDate = [
          String(now.getDate()).padStart(2, "0"), // dd
          String(now.getMonth() + 1).padStart(2, "0"), // mm
          String(now.getFullYear()).slice(-2), // yy
          String(now.getHours()).padStart(2, "0"), // hh
          String(now.getMinutes()).padStart(2, "0"), // mm
          String(now.getSeconds()).padStart(2, "0"), // ss
        ].join("");
        const tempTrackingNumber = `TEMP-${order.orderNumber}-${formattedDate}`;

        const createdShipment = await shipmentRepo.save(
          shipmentRepo.create({
            orderId: order.id,
            trackingNumber: tempTrackingNumber,
            shippingProvider: dto.shippingProvider,
            shippingMethod: dto.shippingMethod || ShippingMethod.STANDARD,
            status: ShipmentStatus.PENDING,
            customer: {
              name: dto.customerName,
              phone: dto.customerPhone,
              address: shippingDestination.addressLine,
              // Sử dụng provider IDs nếu có (đã được mapping ở client)
              provinceId: dto.providerProvinceId || shippingDestination.provinceId,
              districtId: dto.providerDistrictId || shippingDestination.districtId,
              wardId: dto.providerWardId || shippingDestination.wardId,
            },
            metadata: {
              configId: dto.configId,
              shopId: dto.shopId,
              serviceTypeId: dto.serviceTypeId,
            },
            createdBy: userId,
          }),
        );

        // Tạo shipment items
        const shipmentItemsToCreate = dto.shipmentItems.map((item) => {
          return shipmentItemRepo.create({
            shipmentId: createdShipment.id,
            orderItemId: item.orderItemId || null,
            title: item.title,
            quantity: item.quantity,
            price: item.price,
            weight: item.weight || 0,
            length: item.length || 0,
            width: item.width || 0,
            height: item.height || 0,
            sku: item.sku,
            productId: item.productId,
          });
        });

        await shipmentItemRepo.save(shipmentItemsToCreate);

        // Link shipment vào order
        await orderRepo.update(order.id, {
          currentShipmentId: createdShipment.id,
          lastShipmentId: createdShipment.id,
        });
      }

      if (dto.taskId) {
        const task = await taskRepo.findOne({ where: { id: dto.taskId } });
        if (task) {
          await taskRepo.update(dto.taskId, {
            orderId: order.id,
            customerId: finalCustomerId || undefined,
          });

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
        .where("order.id = :id", { id: order.id })
        .getOne();

      if (!createdOrder) {
        throw new Error(`Order with id ${order.id} not found after creation`);
      }

      return createdOrder;
    });
  }
}

