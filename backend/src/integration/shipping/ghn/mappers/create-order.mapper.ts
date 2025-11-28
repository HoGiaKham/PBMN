import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  static toGHN(input: CreateShipmentPayload) {
    return {
      payment_type_id: input.codAmount && input.codAmount > 0 ? 2 : 1, // 1: Người gửi trả, 2: Người nhận trả
      note: input.note || "",
      required_note: "CHOXEMHANGKHONGTHU", // Có thể config
      from_name: input.pick.name,
      from_phone: input.pick.phone,
      from_address: input.pick.address,
      from_ward_name: input.pick.ward,
      from_district_name: input.pick.district,
      from_province_name: input.pick.province,
      to_name: input.customer.name,
      to_phone: input.customer.phone,
      to_address: input.customer.address,
      to_ward_name: input.customer.ward,
      to_district_name: input.customer.district,
      to_province_name: input.customer.province,
      cod_amount: input.codAmount || 0,
      content: input.note || "",
      weight: input.items.reduce((sum, item) => sum + item.weight * item.quantity, 0),
      length: 10, // Default, có thể tính từ items
      width: 10,
      height: 10,
      items: input.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        weight: item.weight,
        code: item.sku || "",
      })),
    };
  }
}

