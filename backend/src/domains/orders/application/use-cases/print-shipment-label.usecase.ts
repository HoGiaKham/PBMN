import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { PrintShipmentLabelDto } from "../dto/print-shipment-label.dto";
import {
  PrintLabelPayload,
  PrintLabelResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { OrderShipmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { IOrderShipmentRepository } from "../../domain/repositories/order-shipment.repository.interface";

/**
 * Use-case để in mã vận đơn
 * Hỗ trợ in nhiều mã vận đơn cùng lúc, group theo configId và gọi từng provider tương ứng
 * ConfigId giống nhau thì provider giống nhau, nhưng provider giống nhau chưa chắc config giống nhau
 */
@Injectable()
export class PrintShipmentLabelUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @Inject(OrderShipmentRepositoryToken)
    private readonly shipmentRepository: IOrderShipmentRepository,
  ) {}

  async execute(dto: PrintShipmentLabelDto): Promise<PrintLabelResult[]> {
    // Tạo timestamp chung cho tất cả shipments trong cùng 1 request
    const printedAt = new Date();

    // 1. Group orders by configId
    // ConfigId giống nhau thì provider giống nhau, nhưng provider giống nhau chưa chắc config giống nhau
    const ordersByConfigId = new Map<string, typeof dto.orders>();

    for (const order of dto.orders) {
      const configId = order.configId;
      if (!ordersByConfigId.has(configId)) {
        ordersByConfigId.set(configId, []);
      }
      ordersByConfigId.get(configId)!.push(order);
    }

    // 2. Process each configId group
    const results: PrintLabelResult[] = [];
    const shipmentIdsToUpdate: string[] = [];

    for (const [, orders] of ordersByConfigId.entries()) {
      // Lấy provider từ order đầu tiên trong group (vì configId giống nhau thì provider giống nhau)
      if (orders.length === 0) continue;

      const firstOrder = orders[0];
      const provider: ShippingProvider = firstOrder.shippingProvider;

      // Skip INTERNAL provider - không có API để in label
      if (provider === ShippingProvider.INTERNAL) {
        // INTERNAL không có API print label, bỏ qua group này
        continue;
      }

      const shippingProvider = this.shippingFactory.getProviderByEnum(provider);
      if (!shippingProvider) {
        // Provider không available, bỏ qua
        continue;
      }

      // Build payload for this configId group
      const payload: PrintLabelPayload = {
        orders: orders.map((order) => ({
          shipmentId: order.shipmentId,
          orderId: order.orderId,
          trackingCode: order.trackingCode,
          configId: order.configId,
        })),
      };

      // Call provider to get print label
      const result = await shippingProvider.printLabel(payload);

      // Đảm bảo result có provider field
      if (!result.provider) {
        result.provider = provider;
      }

      // Collect shipment IDs để update printedAt sau khi tất cả print thành công
      for (const order of orders) {
        shipmentIdsToUpdate.push(order.shipmentId);
      }

      // Giữ nguyên result, không extract allResults - để frontend xử lý
      results.push(result);
    }

    if (results.length === 0) {
      throw new Error("No orders to print");
    }

    // Update printedAt cho tất cả shipments với cùng timestamp
    if (shipmentIdsToUpdate.length > 0) {
      try {
        // Update tất cả shipments cùng lúc
        await Promise.all(
          shipmentIdsToUpdate.map((shipmentId) =>
            this.shipmentRepository.update(shipmentId, { printedAt }),
          ),
        );
      } catch (error) {
        // Log error nhưng không throw - print label đã thành công
        console.error("Failed to update printedAt for shipments:", error);
      }
    }

    return results;
  }
}
