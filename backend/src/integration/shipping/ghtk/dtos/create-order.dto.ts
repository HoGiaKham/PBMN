import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export interface CreateOrderDto extends CreateShipmentPayload {
  token?: string;
  clientSource?: string;
}

