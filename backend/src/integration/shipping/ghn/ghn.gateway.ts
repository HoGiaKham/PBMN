import { Injectable } from "@nestjs/common";
import { GHNShippingProvider } from "./ghn.shipping-provider";
import {
  CreateShipmentPayload,
  CalculateFeePayload,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
} from "src/application/shipping/ports/shipping-provider.port";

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

  async tracking(payload: GetTrackingStatusPayload) {
    return this.provider.getTrackingStatus(payload);
  }

  async cancelOrder(payload: CancelShipmentPayload) {
    return this.provider.cancelShipment(payload);
  }

  async calculateFee(payload: CalculateFeePayload) {
    return this.provider.calculateFee(payload);
  }
}

