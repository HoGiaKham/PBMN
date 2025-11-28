import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  static toGHTK(input: CreateShipmentPayload) {
    return {
      products: input.items.map((item) => ({
        name: item.name,
        weight: item.weight,
        quantity: item.quantity,
        product_code: item.sku || "",
      })),
      order: {
        id: input.orderId,

        pick_name: input.pick.name,
        pick_address: input.pick.address,
        pick_province: input.pick.province,
        pick_district: input.pick.district,
        pick_ward: input.pick.ward,
        pick_tel: input.pick.phone,

        name: input.customer.name,
        tel: input.customer.phone,
        address: input.customer.address,
        province: input.customer.province,
        district: input.customer.district,
        ward: input.customer.ward,
        hamlet: input.customer.hamlet ?? "Khác",

        is_freeship: input.isFreeShip ? "1" : "0",
        pick_money: input.codAmount ?? 0,
        value: 0, // GHTK không yêu cầu orderValue trong payload này
        transport: input.transport ?? "fly",
        pick_option: input.pickOption ?? "cod",
        note: input.note ?? "",
        pick_date: input.pickDate,
        gam_solutions:
          input.gamSolutions?.map((id) => ({ solution_id: id })) ?? [],
      },
    };
  }
}
