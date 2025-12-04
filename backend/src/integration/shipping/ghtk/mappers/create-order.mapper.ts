import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format GHTK API
   * Note: Payload có provinceId/districtId/wardId (internal UUIDs)
   * GHTK shipping provider sẽ convert IDs sang names qua AddressMapperService
   */
  static toGHTK(input: CreateShipmentPayload & {
    pickProvinceName?: string;
    pickDistrictName?: string;
    pickWardName?: string;
    customerProvinceName?: string;
    customerDistrictName?: string;
    customerWardName?: string;
  }) {
    return {
      products: input.items.map((item) => ({
        name: item.title, // Map title -> name for GHTK
        weight: item.weight,
        quantity: item.quantity,
        product_code: item.sku || "",
      })),
      order: {
        id: input.orderId,

        pick_name: input.pick.name,
        pick_address: input.pick.address,
        pick_province: input.pickProvinceName || "Unknown",
        pick_district: input.pickDistrictName || "Unknown",
        pick_ward: input.pickWardName || "Unknown",
        pick_tel: input.pick.phone,

        name: input.customer.name,
        tel: input.customer.phone,
        address: input.customer.address,
        province: input.customerProvinceName || "Unknown",
        district: input.customerDistrictName || "Unknown",
        ward: input.customerWardName || "Unknown",
        hamlet: input.customer.hamlet ?? "Khác",

        is_freeship: input.isFreeShip ? "1" : "0",
        pick_money: input.codAmount ?? 0,
        value: 0, // GHTK không yêu cầu orderValue trong payload này
        transport: input.transport ?? "fly",
        pick_option: input.pickOption ?? "cod",
        note: input.note ?? "",
        pick_date: input.pickDate,
      },
    };
  }
}
