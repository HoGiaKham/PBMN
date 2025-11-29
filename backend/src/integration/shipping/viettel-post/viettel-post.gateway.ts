import { Injectable } from "@nestjs/common";
import { ViettelPostShippingProvider } from "./viettel-post.shipping-provider";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

/**
 * Gateway cho ViettelPost
 * Wrapper để dễ sử dụng từ các module khác
 * 
 * @deprecated Nên sử dụng ShippingProviderFactory trực tiếp thay vì gateway này
 */
@Injectable()
export class ViettelPostGateway {
  constructor(private readonly provider: ViettelPostShippingProvider) {}

  async createOrder(payload: CreateShipmentPayload) {
    return this.provider.createShipment(payload);
  }

  async tracking(trackingCode: string, options?: { token?: string }) {
    return this.provider.getTrackingStatus({
      trackingCode,
      ...options,
    });
  }

  async cancelOrder(trackingCode: string, options?: { token?: string }) {
    return this.provider.cancelShipment({
      trackingCode,
      ...options,
    });
  }

  async calculateFee(payload: {
    fromProvince: string;
    fromDistrict: string;
    fromWard: string;
    toProvince: string;
    toDistrict: string;
    toWard: string;
    weight: number;
    codAmount?: number;
    token?: string;
  }) {
    return this.provider.calculateFee(payload);
  }
}

