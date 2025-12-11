import {
  CreateShipmentPayload,
  VTPProviderMetadata,
} from "src/application/shipping/ports/shipping-provider.port";

/**
 * ViettelPost Create Order DTO - sử dụng VTP metadata
 */
export type CreateOrderDto = CreateShipmentPayload<VTPProviderMetadata>;
