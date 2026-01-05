import { Injectable } from "@nestjs/common";
import { ViettelPostShippingProvider } from "./viettel-post.shipping-provider";
import {
  CreateShipmentPayload,
  CalculateFeePayload,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
  UpdateShipmentPayload,
  GetConfigPayload,
} from "src/application/shipping/ports/shipping-provider.port";
import { ValidateShipmentPayload } from "src/application/shipping/ports/payloads/validate-shipment.payload";

/**
 * Gateway cho ViettelPost
 * Cung cấp các operations bổ sung như updateOrder, fetchConfig
 */
@Injectable()
export class ViettelPostGateway {
  constructor(private readonly provider: ViettelPostShippingProvider) {}

  /**
   * Tạo vận đơn
   */
  async createOrder(payload: CreateShipmentPayload) {
    return this.provider.createShipment(payload);
  }

  /**
   * Cập nhật vận đơn
   */
  async updateOrder(payload: UpdateShipmentPayload) {
    const providerPort = this.provider as any;
    if (!providerPort.updateShipment) {
      throw new Error("ViettelPost provider does not support updateShipment");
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
    const providerPort = this.provider as any;
    if (!providerPort.getConfig) {
      return { message: "ViettelPost không cần cấu hình thêm" };
    }
    return providerPort.getConfig(payload);
  }
  
  async validateShipment(payload: ValidateShipmentPayload) {
    return this.provider.validateShipment(payload);
  }
}
