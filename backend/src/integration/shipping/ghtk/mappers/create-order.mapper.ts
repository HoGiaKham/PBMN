import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format GHTK API
   * Note: GHTK sử dụng names (tên) cho province/district/ward
   * Payload từ frontend đã có providerProvinceId, providerDistrictId, providerWardId là names
   */
  static toGHTK(input: CreateShipmentPayload & {
    pickProvinceName?: string;
    pickDistrictName?: string;
    pickWardName?: string;
    customerProvinceName?: string;
    customerDistrictName?: string;
    customerWardName?: string;
  }) {
    // Tính tổng giá trị đơn hàng từ items (value = sum of price * quantity)
    const orderValue = input.items.reduce(
      (sum, item) => sum + (item.price || 0) * item.quantity,
      0
    );

    return {
      products: input.items.map((item) => ({
        name: item.title,
        weight: item.weight,
        quantity: item.quantity,
        product_code: item.sku || "",
      })),
      order: {
        id: input.orderId,

        pick_name: input.pick.name,
        pick_address: input.pick.address,
        pick_province: input.pickProvinceName || input.pick.province || "Unknown",
        pick_district: input.pickDistrictName || input.pick.district || "Unknown",
        pick_ward: input.pickWardName || input.pick.ward || "Unknown",
        pick_tel: input.pick.phone,

        name: input.customer.name,
        tel: input.customer.phone,
        address: input.customer.address,
        province: input.customerProvinceName || input.customer.providerProvinceId || "Unknown",
        district: input.customerDistrictName || input.customer.providerDistrictId || "Unknown",
        ward: input.customerWardName || input.customer.providerWardId || "Unknown",
        hamlet: input.customer.hamlet ?? "Khác",

        is_freeship: input.isFreeShip ? "1" : "0",
        pick_money: input.codAmount ?? 0,
        value: orderValue,
        transport: input.transport ?? "fly",
        pick_option: input.pickOption ?? "cod",
        note: input.note ?? "",
        pick_date: input.pickDate,
        // gam_solutions: optional, có thể thêm sau nếu cần
      },
    };
  }
}
