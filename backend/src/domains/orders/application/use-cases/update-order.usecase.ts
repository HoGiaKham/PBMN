import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { ShipmentStatus, ShippingMethod } from "src/shared/enums/order.enums";
import { DataSource } from "typeorm";
import { CustomersService } from "../../../customers/customers.service";
import { OrderItemEntity } from "../../domain/entities/order-item.entity";
import { OrderShipmentItemEntity } from "../../domain/entities/order-shipment-item.entity";
import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderEntity } from "../../domain/entities/order.entity";
import { UpdateOrderDto } from "../dto/update-order.dto";
import {
  calculateOrderTotalsFromItems,
  calculateTotalWeight,
  canCreateOrUpdateShipment,
  mapItemDtoToEntityData,
  normalizeShippingAddress,
  validateCustomerInfoForShipment,
  validateShippingAddressForShipment
} from "../utils/order.utils";
import { FindOrderByIdUseCase } from "./find-order-by-id.usecase";

@Injectable()
export class UpdateOrderUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly customersService: CustomersService,
    private readonly findOrderById: FindOrderByIdUseCase,
  ) { }


  async execute(userId: string, dto: UpdateOrderDto): Promise<OrderEntity> {
    const orderCheck = await this.findOrderById.execute(dto.orderId);
    if (!orderCheck) {
      throw new NotFoundException(`Order with id ${dto.orderId} not found`);
    }

    return await this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(OrderEntity);
      const orderItemRepo = manager.getRepository(OrderItemEntity);
      const shipmentRepo = manager.getRepository(OrderShipmentEntity);
      const shipmentItemRepo = manager.getRepository(OrderShipmentItemEntity);
      const configRepo = manager.getRepository(IntegrationConfigEntity);

      const config = await configRepo.findOne({ where: { id: dto.configId } });
      if (!config) {
        throw new NotFoundException(`Integration config with id ${dto.configId} not found`);
      }

      const order = await orderRepo
        .createQueryBuilder("order")
        .leftJoinAndSelect("order.customer", "customer")
        .leftJoinAndSelect("order.items", "items")
        .leftJoin("order.creator", "creator")
        .addSelect(["creator.id", "creator.fullName"])
        .leftJoin("order.updater", "updater")
        .addSelect(["updater.id", "updater.fullName"])
        .where("order.id = :id", { id: dto.orderId })
        .getOne();

      if (!order) {
        throw new NotFoundException(`Order with id ${dto.orderId} not found`);
      }

      // Normalize shipping address từ shippingAddress object hoặc từ các field riêng lẻ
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
        await this.customersService.syncCustomerFromOrder({
          customerId: dto.customerId || order.customerId,
          sourcePlatformId: dto.sourcePlatformId,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          customerEmail: dto.customerEmail,
        });

      const orderUpdates: Partial<OrderEntity> = {
        updatedBy: userId,
      };

      // Chỉ tính totals khi có items (không fallback vào existing values)
      if (dto.items && dto.items.length > 0) {
        const totals = calculateOrderTotalsFromItems(
          dto.items,
          dto.discount,
          dto.shippingFee,
          dto.tax,
          dto.freeShipping,
        );

        orderUpdates.subtotal = totals.subtotal;
        orderUpdates.discount = totals.discount;
        orderUpdates.shippingFee = totals.shippingFee;
        orderUpdates.tax = totals.tax;
        orderUpdates.totalAmount = totals.totalAmount;
      }

      if (dto.customerPhone !== undefined) {
        orderUpdates.customerPhone = dto.customerPhone;
      }

      if (updatedCustomerId !== order.customerId) {
        orderUpdates.customerId = updatedCustomerId;
      }

      if (dto.orderStatus !== undefined) {
        orderUpdates.orderStatus = dto.orderStatus;
      }
      if (dto.cancelReason !== undefined)
        orderUpdates.cancelReason = dto.cancelReason;
      if (dto.channelId !== undefined) orderUpdates.channelId = dto.channelId;
      if (dto.paymentStatus !== undefined)
        orderUpdates.paymentStatus = dto.paymentStatus;
      if (dto.paymentMethod !== undefined)
        orderUpdates.paymentMethod = dto.paymentMethod;
      if (dto.shippingAddress !== undefined) {
        orderUpdates.shippingAddressLine = shippingDestination?.addressLine;
        orderUpdates.shippingProvinceId = shippingDestination?.provinceId;
        orderUpdates.shippingDistrictId = shippingDestination?.districtId;
        orderUpdates.shippingWardId = shippingDestination?.wardId;
        orderUpdates.shippingCountry = shippingDestination?.country ?? "VN";
      }
      if (dto.notes !== undefined) orderUpdates.notes = dto.notes;
      if (dto.customerNote !== undefined)
        orderUpdates.customerNote = dto.customerNote;

      const totalWeight = calculateTotalWeight(dto.items) || 0;
      if (totalWeight !== undefined) {
        orderUpdates.totalWeight = totalWeight
      }

      await orderRepo.update(dto.orderId, orderUpdates);

      // Lưu mapping productId -> orderItemId mới để link shipment items
      const productIdToOrderItemIdMap: Map<string, string> = new Map();

      if (dto.items && dto.items.length > 0) {
        await orderItemRepo.delete({ orderId: dto.orderId });

        // Build array của existing items để match theo index
        const existingItems = order.items && Array.isArray(order.items) ? order.items : [];

        const itemsToCreate = dto.items.map((item, index) => {
          // Match existing item theo index để preserve wlh nếu không được cung cấp mới
          const existingItem = existingItems[index] || null;

          return orderItemRepo.create(
            mapItemDtoToEntityData(item, dto.orderId, existingItem),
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
        // TypeScript assertion: sau khi check, các giá trị này đã được validate
        if (!shippingDestination || !dto.shipmentItems) {
          throw new BadRequestException("Missing required shipment data");
        }

        // Validate thông tin khách hàng (throw error nếu thiếu hoặc không hợp lệ)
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

        // Validate địa chỉ giao hàng (throw error nếu thiếu)
        try {
          validateShippingAddressForShipment(shippingDestination);
        } catch (error: any) {
          throw new BadRequestException(
            `Invalid shipping address for shipment: ${error.message}`,
          );
        }

        // Tìm shipment hiện có của order
        const existingShipment = await shipmentRepo.findOne({
          where: { orderId: dto.orderId },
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
              name: dto.pickName || "",
              phone: dto.pickPhone || "",
              address: dto.pickAddress || "",
              provinceId: dto.pickProvinceId,
              districtId: dto.pickDistrictId,
              wardId: dto.pickWardId,
              providerProvinceId: dto.pickProviderProvinceId,
              providerDistrictId: dto.pickProviderDistrictId,
              providerWardId: dto.pickProviderWardId,
            },
            metadata: {
              configId: config.id,
              configName: config.name,
              shopId: dto.shopId,
              serviceTypeId: dto.serviceTypeId,
            },
            needCheck: true,
          });

          // Xóa shipment items cũ và tạo mới
          await shipmentItemRepo.delete({ shipmentId: existingShipment.id });

          const shipmentItemsToCreate = dto.shipmentItems.map((item) => {
            // Map orderItemId mới từ productId nếu có
            // Nếu không có productId hoặc không tìm thấy, set null
            const newOrderItemId = item.productId
              ? productIdToOrderItemIdMap.get(item.productId) || null
              : null;

            return shipmentItemRepo.create({
              shipmentId: existingShipment.id,
              orderItemId: newOrderItemId,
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
          await orderRepo.update(dto.orderId, {
            currentShipmentId: existingShipment.id,
            lastShipmentId: existingShipment.id,
          });
        } else {
          // Tạo shipment mới (tương tự create-order)
          const createdShipment = await shipmentRepo.save(
            shipmentRepo.create({
              orderId: dto.orderId,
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
                name: dto.pickName || "",
                phone: dto.pickPhone || "",
                address: dto.pickAddress || "",
                provinceId: dto.pickProvinceId,
                districtId: dto.pickDistrictId,
                wardId: dto.pickWardId,
                providerProvinceId: dto.pickProviderProvinceId,
                providerDistrictId: dto.pickProviderDistrictId,
                providerWardId: dto.pickProviderWardId,
              },
              metadata: {
                configId: config.id,
                configName: config.name,
                shopId: dto.shopId,
                serviceTypeId: dto.serviceTypeId,
              },
              createdBy: userId,
              needCheck: true,
            }),
          );

          // Tạo shipment items
          const shipmentItemsToCreate = dto.shipmentItems.map((item) => {
            // Map orderItemId mới từ productId nếu có
            // Nếu không có productId hoặc không tìm thấy, set null
            const newOrderItemId = item.productId
              ? productIdToOrderItemIdMap.get(item.productId) || null
              : null;

            return shipmentItemRepo.create({
              shipmentId: createdShipment.id,
              orderItemId: newOrderItemId,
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
          await orderRepo.update(dto.orderId, {
            currentShipmentId: createdShipment.id,
            lastShipmentId: createdShipment.id,
          });
        }
      }

      const updatedOrder = await this.findOrderById.execute(dto.orderId);
      if (!updatedOrder) {
        throw new NotFoundException(`Order with id ${dto.orderId} not found after update`);
      }

      return updatedOrder;
    });
  }


}

