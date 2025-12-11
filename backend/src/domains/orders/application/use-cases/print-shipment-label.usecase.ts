import { Injectable, Inject } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { PrintShipmentLabelDto } from "../dto/print-shipment-label.dto";
import { PrintLabelPayload, PrintLabelResult } from "src/application/shipping/ports/shipping-provider.port";
import { ShippingProvider } from "src/shared/enums/order.enums";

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
  ) { }

  async execute(dto: PrintShipmentLabelDto): Promise<PrintLabelResult[]> {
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
        orders: orders.map(order => ({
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
      
      results.push(result);
    }
 
    if (results.length === 0) {
      throw new Error("No orders to print");
    }
    
    return results;
  }
}

