import { Injectable } from "@nestjs/common";
import { SPXShippingProvider } from "./spx.shipping-provider";
import {
  CreateShipmentPayload,
  CalculateFeePayload,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
  UpdateShipmentPayload,
  GetConfigPayload,
} from "src/application/shipping/ports/shipping-provider.port";

/**
 * Gateway cho SPX (Shopee Express)
 * Cung cấp các operations bổ sung như updateOrder, fetchConfig
 */
@Injectable()
export class SPXGateway {
  constructor(private readonly provider: SPXShippingProvider) {}

  /**
   * Tạo vận đơn
   */
  async createOrder(payload: CreateShipmentPayload) {
    return this.provider.createShipment(payload as any);
  }

  /**
   * Cập nhật vận đơn
   */
  async updateOrder(payload: UpdateShipmentPayload) {
    const providerPort = this.provider as any;
    if (!providerPort.updateShipment) {
      throw new Error("SPX provider does not support updateShipment");
    }
    return providerPort.updateShipment(payload);
  }

  /**
   * Tracking vận đơn
   */
  async tracking(payload: GetTrackingStatusPayload) {
    return this.provider.getTrackingStatus(payload);
  }

  /**
   * Hủy vận đơn
   */
  async cancelOrder(payload: CancelShipmentPayload) {
    return this.provider.cancelShipment(payload);
  }

  /**
   * Tính phí vận chuyển
   */
  async calculateFee(payload: CalculateFeePayload) {
    return this.provider.calculateFee(payload);
  }

  /**
   * Fetch provider config (shops, service types, etc.)
   */
  async fetchConfig(payload: GetConfigPayload) {
    return this.provider.getConfig(payload);
  }
}

