import { Injectable } from "@nestjs/common";
import { CreateOrderDto } from "../dto/create-order.dto";
import { OrderEntity } from "../../domain/entities/order.entity";
import { CreateOrUpdateOrderUseCase } from "./create-or-update-order.usecase";

/**
 * Wrapper use case for creating orders
 * Delegates to CreateOrUpdateOrderUseCase for backward compatibility
 */
@Injectable()
export class CreateOrderUseCase {
  constructor(
    private readonly createOrUpdateOrder: CreateOrUpdateOrderUseCase,
  ) {}

  async execute(userId: string, dto: CreateOrderDto): Promise<OrderEntity> {
    // Convert CreateOrderDto to CreateOrUpdateOrderDto
    return this.createOrUpdateOrder.execute(userId, {
      // Source information
      orderType: dto.orderType,
      conversationId: dto.conversationId,
      sourcePlatformId: dto.sourcePlatformId,
      taskId: dto.taskId,
      channelId: dto.channelId,
      providerId: dto.providerId,
      // Customer information
      customerId: dto.customerId,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      customerEmail: dto.customerEmail,
      customerNote: dto.customerNote,
      // Order items
      items: dto.items,
      // Pricing
      discount: dto.discount,
      shippingFee: dto.shippingFee,
      tax: dto.tax,
      freeShipping: dto.freeShipping,
      // Payment
      paymentStatus: dto.paymentStatus,
      paymentMethod: dto.paymentMethod,
      // Shipping address
      shippingAddress: dto.shippingAddress,
      shippingAddressLine: dto.shippingAddressLine,
      shippingProvinceId: dto.shippingProvinceId,
      shippingDistrictId: dto.shippingDistrictId,
      shippingWardId: dto.shippingWardId,
      shippingCountry: dto.shippingCountry,
      providerProvinceId: dto.providerProvinceId,
      providerDistrictId: dto.providerDistrictId,
      providerWardId: dto.providerWardId,
      // Notes
      notes: dto.notes,
      // Shipment data
      shippingProvider: dto.shippingProvider,
      shippingMethod: dto.shippingMethod,
      configId: dto.configId,
      shopId: dto.shopId,
      shipmentItems: dto.shipmentItems,
      // Pick address
      pickName: dto.pickName,
      pickPhone: dto.pickPhone,
      pickAddress: dto.pickAddress,
      pickProvinceId: dto.pickProvinceId,
      pickDistrictId: dto.pickDistrictId,
      pickWardId: dto.pickWardId,
      pickProviderProvinceId: dto.pickProviderProvinceId,
      pickProviderDistrictId: dto.pickProviderDistrictId,
      pickProviderWardId: dto.pickProviderWardId,
    });
  }
}
