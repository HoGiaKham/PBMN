import { Injectable } from "@nestjs/common";
import { CreateOrUpdateOrderDto } from "../dto/create-or-update-order.dto";
import { CreateOrderUseCase } from "./create-order.usecase";
import { UpdateOrderUseCase } from "./update-order.usecase";
import { OrderEntity } from "../../domain/entities/order.entity";
import { CreateOrderDto } from "../dto/create-order.dto";
import { UpdateOrderDto } from "../dto/update-order.dto";

/**
 * Use-case để tạo hoặc cập nhật đơn hàng
 * Nếu có orderId thì update, không có thì create
 * Chỉ update Order, không update shipment trực tiếp (trừ status)
 */
@Injectable()
export class CreateOrUpdateOrderUseCase {
  constructor(
    private readonly createOrder: CreateOrderUseCase,
    private readonly updateOrder: UpdateOrderUseCase,
  ) { }

  async execute(userId: string, dto: CreateOrUpdateOrderDto): Promise<OrderEntity> {
    const isUpdate = !!dto.orderId;

    if (isUpdate) {
      // Update existing order
      // Convert CreateOrUpdateOrderDto to UpdateOrderDto
      const updateDto: UpdateOrderDto = {
        orderId: dto.orderId!,
        customerId: dto.customerId,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        customerEmail: dto.customerEmail,
        shippingAddressLine: dto.shippingAddressLine,
        shippingProvinceId: dto.shippingProvinceId,
        shippingDistrictId: dto.shippingDistrictId,
        shippingWardId: dto.shippingWardId,
        shippingCountry: dto.shippingCountry,
        items: dto.items,
        discount: dto.discount,
        shippingFee: dto.shippingFee,
        tax: dto.tax,
        freeShipping: dto.freeShipping,
        paymentStatus: dto.paymentStatus,
        paymentMethod: dto.paymentMethod,
        notes: dto.notes,
        customerNote: dto.customerNote,
        // Shipment data - chỉ tạo/update shipment nếu có các field này
        shippingProvider: dto.shippingProvider,
        shippingMethod: dto.shippingMethod,
        configId: dto.configId,
        shopId: dto.shopId,
        serviceTypeId: dto.serviceTypeId,
        shipmentItems: dto.shipmentItems,
        providerProvinceId: dto.providerProvinceId,
        providerDistrictId: dto.providerDistrictId,
        providerWardId: dto.providerWardId,
      };

      return this.updateOrder.execute(userId, updateDto);
    } else {
      // Create new order
      // Convert CreateOrUpdateOrderDto to CreateOrderDto
      const createDto: CreateOrderDto = {
        orderType: dto.orderType,
        conversationId: dto.conversationId,
        sourcePlatformId: dto.sourcePlatformId,
        taskId: dto.taskId,
        customerId: dto.customerId,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        customerEmail: dto.customerEmail,
        providerId: dto.providerId,
        channelId: dto.channelId,
        shippingAddressLine: dto.shippingAddressLine,
        shippingProvinceId: dto.shippingProvinceId,
        shippingDistrictId: dto.shippingDistrictId,
        shippingWardId: dto.shippingWardId,
        shippingCountry: dto.shippingCountry,
        items: dto.items,
        discount: dto.discount,
        shippingFee: dto.shippingFee,
        tax: dto.tax,
        freeShipping: dto.freeShipping,
        paymentStatus: dto.paymentStatus,
        paymentMethod: dto.paymentMethod,
        notes: dto.notes,
        customerNote: dto.customerNote,
        // Shipment data - chỉ tạo shipment nếu có các field này
        shippingProvider: dto.shippingProvider,
        shippingMethod: dto.shippingMethod,
        configId: dto.configId,
        shopId: dto.shopId,
        serviceTypeId: dto.serviceTypeId,
        shipmentItems: dto.shipmentItems,
        providerProvinceId: dto.providerProvinceId,
        providerDistrictId: dto.providerDistrictId,
        providerWardId: dto.providerWardId,
      };

      return this.createOrder.execute(userId, createDto);
    }
  }
}

