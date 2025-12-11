import {
  CreateShipmentPayload,
  GHNProviderMetadata,
} from "src/application/shipping/ports/shipping-provider.port";

/**
 * GHN Create Order DTO - sử dụng GHN metadata
 */
export type CreateOrderDto = CreateShipmentPayload<GHNProviderMetadata>;
