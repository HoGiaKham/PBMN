import { Injectable } from "@nestjs/common";
import { GHNShippingProvider } from "./ghn.shipping-provider";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

/**
 * Gateway cho GHN
 * Wrapper để dễ sử dụng từ các module khác
 * 
 * @deprecated Nên sử dụng ShippingProviderFactory trực tiếp thay vì gateway này
 */
@Injectable()
export class GHNGateway {
  constructor(private readonly provider: GHNShippingProvider) {}

  async createOrder(payload: CreateShipmentPayload) {
    return this.provider.createShipment(payload);
  }

  async tracking(trackingCode: string, options?: { token?: string; shopId?: string }) {
    return this.provider.getTrackingStatus(trackingCode, options);
  }

  async cancelOrder(trackingCode: string, options?: { token?: string; shopId?: string }) {
    return this.provider.cancelShipment(trackingCode, options);
  }

  async calculateFee(payload: {
    fromDistrictId: number;
    fromWardCode: string;
    toDistrictId: number;
    toWardCode: string;
    weight: number;
    serviceTypeId?: number;
    serviceId?: number;
    insuranceValue?: number;
    coupon?: string;
    token?: string;
    shopId?: string;
  }) {
    return this.provider.calculateFee(payload);
  }
}

