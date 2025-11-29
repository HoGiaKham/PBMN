import { Injectable } from "@nestjs/common";
import { GHTKShippingProvider } from "./ghtk.shipping-provider";
import {
  CreateShipmentPayload,
  CalculateFeePayload,
} from "src/application/shipping/ports/shipping-provider.port";

/**
 * Gateway cho GHTK
 * Wrapper để dễ sử dụng từ các module khác
 * 
 * @deprecated Nên sử dụng ShippingProviderFactory trực tiếp thay vì gateway này
 */
@Injectable()
export class GHTKGateway {
  constructor(private readonly provider: GHTKShippingProvider) {}

  async createOrder(payload: CreateShipmentPayload) {
    return this.provider.createShipment(payload);
  }

  async tracking(trackingCode: string, options?: { token?: string; clientSource?: string }) {
    return this.provider.getTrackingStatus({
      trackingCode,
      ...options,
    });
  }

  async cancelOrder(trackingCode: string, options?: { token?: string; clientSource?: string }) {
    return this.provider.cancelShipment({
      trackingCode,
      ...options,
    });
  }

  async calculateFee(payload: CalculateFeePayload) {
    return this.provider.calculateFee(payload);
  }
}
