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
        // Thông tin khách hàng
        customerId: dto.customerId,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        customerEmail: dto.customerEmail,
        customerNote: dto.customerNote,
        // Thông tin đơn hàng
        items: dto.items,
        discount: dto.discount,
        shippingFee: dto.shippingFee,
        tax: dto.tax,
        freeShipping: dto.freeShipping,
        paymentStatus: dto.paymentStatus,
        paymentMethod: dto.paymentMethod,
        notes: dto.notes,
        // Shipment data - chỉ tạo/update shipment nếu có các field này
        shippingProvider: dto.shippingProvider,
        shippingMethod: dto.shippingMethod,
        configId: dto.configId,
        shopId: dto.shopId,
        // Thông tin kiện hàng
        shipmentItems: dto.shipmentItems,
        // Địa chỉ lấy hàng
        pickName: dto.pickName,
        pickPhone: dto.pickPhone,
        pickAddress: dto.pickAddress,
        pickProvinceId: dto.pickProvinceId,
        pickDistrictId: dto.pickDistrictId,
        pickWardId: dto.pickWardId,
        pickProviderProvinceId: dto.pickProviderProvinceId,
        pickProviderDistrictId: dto.pickProviderDistrictId,
        pickProviderWardId: dto.pickProviderWardId,
        // Địa chỉ giao hàng
        shippingAddressLine: dto.shippingAddressLine,
        shippingProvinceId: dto.shippingProvinceId,
        shippingDistrictId: dto.shippingDistrictId,
        shippingWardId: dto.shippingWardId,
        shippingCountry: dto.shippingCountry,
        providerProvinceId: dto.providerProvinceId,
        providerDistrictId: dto.providerDistrictId,
        providerWardId: dto.providerWardId,
      };

      return this.updateOrder.execute(userId, updateDto);
    } else {
      // Create new order
      // Convert CreateOrUpdateOrderDto to CreateOrderDto
      const createDto: CreateOrderDto = {
        // Thông tin nguồn
        orderType: dto.orderType,
        conversationId: dto.conversationId,
        sourcePlatformId: dto.sourcePlatformId,
        taskId: dto.taskId,
        channelId: dto.channelId,
        providerId: dto.providerId,
        // Thông tin khách hàng
        customerId: dto.customerId,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        customerEmail: dto.customerEmail,
        customerNote: dto.customerNote,
        // Thông tin đơn hàng
        items: dto.items,
        discount: dto.discount,
        shippingFee: dto.shippingFee,
        tax: dto.tax,
        freeShipping: dto.freeShipping,
        paymentStatus: dto.paymentStatus,
        paymentMethod: dto.paymentMethod,
        notes: dto.notes,
        // Thông tin vận chuyển
        shippingProvider: dto.shippingProvider,
        shippingMethod: dto.shippingMethod,
        configId: dto.configId,
        shopId: dto.shopId,
        // Thông tin kiện hàng
        shipmentItems: dto.shipmentItems,
        // Địa chỉ lấy hàng
        pickName: dto.pickName,
        pickPhone: dto.pickPhone,
        pickAddress: dto.pickAddress,
        pickProvinceId: dto.pickProvinceId,
        pickDistrictId: dto.pickDistrictId,
        pickWardId: dto.pickWardId,
        pickProviderProvinceId: dto.pickProviderProvinceId,
        pickProviderDistrictId: dto.pickProviderDistrictId,
        pickProviderWardId: dto.pickProviderWardId,
        // Địa chỉ giao hàng
        shippingAddressLine: dto.shippingAddressLine,
        shippingProvinceId: dto.shippingProvinceId,
        shippingDistrictId: dto.shippingDistrictId,
        shippingWardId: dto.shippingWardId,
        shippingCountry: dto.shippingCountry,
        providerProvinceId: dto.providerProvinceId,
        providerDistrictId: dto.providerDistrictId,
        providerWardId: dto.providerWardId,
      };

      return this.createOrder.execute(userId, createDto);
    }
  }
}

