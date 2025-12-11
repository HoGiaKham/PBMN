import {
  CreateShipmentPayload,
  GHTKProviderMetadata,
} from "src/application/shipping/ports/shipping-provider.port";

/**
 * GHTK Create Order DTO - sử dụng GHTK metadata
 */
export type CreateOrderDto = CreateShipmentPayload<GHTKProviderMetadata>;
