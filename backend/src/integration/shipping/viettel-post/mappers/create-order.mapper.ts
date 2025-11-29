import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format ViettelPost API
   */
  static toViettelPost(input: CreateShipmentPayload) {
    return {
      // Customer information
      receiverName: input.customer.name,
      receiverPhone: input.customer.phone,
      receiverAddress: input.customer.address,
      receiverProvince: input.customer.province,
      receiverDistrict: input.customer.district,
      receiverWard: input.customer.ward,
      
      // Pickup information
      senderName: input.pick.name,
      senderPhone: input.pick.phone,
      senderAddress: input.pick.address,
      senderProvince: input.pick.province,
      senderDistrict: input.pick.district,
      senderWard: input.pick.ward,
      
      // Order information
      codAmount: input.codAmount || 0,
      weight: input.items.reduce((sum, item) => sum + item.weight * item.quantity, 0),
      note: input.note || "",
      
      // Items
      items: input.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        weight: item.weight,
        sku: item.sku || "",
      })),
    };
  }
}

