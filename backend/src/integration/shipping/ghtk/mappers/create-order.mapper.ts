import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format GHTK API
   * Note: GHTK sử dụng names (tên) cho province/district/ward
   * Payload từ frontend đã có providerProvinceId, providerDistrictId, providerWardId là names
   */
  static toGHTK(input: CreateShipmentPayload) {
    // Tính tổng giá trị đơn hàng từ items (value = sum of price * quantity)
    const orderValue = input.items.reduce(
      (sum, item) => sum + (item.price || 0) * item.quantity,
      0,
    );
    
    const totalWeight = input.items.reduce(
      (sum, item) => sum + (item.weight || 0) * item.quantity,
      0,
    ) / 1000;

    const payload = totalWeight >= 20 ? { "3pl": 1 } : {}; // 20kg thì thêm field

    return {
      products: input.items.map((item) => ({
        name: item.title,
        weight: parseInt(item.weight.toString()) / 1000, // khối lượng của hệ thống lưu là gram, cần chú ý thêm field weight_option = 'gram'
        quantity: item.quantity,
        product_code: item.sku,
        width: 10,
        height: 10,
        length: 10,
      })),
      order: {
        id: input.orderId,

        pick_name: input.pick.name,
        pick_address: input.pick.address,
        pick_province: input.pick.providerProvinceId,
        pick_district: input.pick.providerDistrictId,
        // pick_ward: input.pick.providerWardId,
        pick_tel: input.pick.phone,
        // weight_option: "gram",
        name: input.customer.name,
        tel: input.customer.phone,
        address: input.customer.address,
        province: input.customer.providerProvinceId,
        district: input.customer.providerDistrictId,
        ward: input.customer.providerWardId,
        hamlet:
          input.customer.hamlet && input.customer.hamlet !== ""
            ? input.customer.hamlet
            : "Khác",
        transport: input.transport || "road", // 'road' | 'fly'
        is_freeship: input.isFreeShip ? "1" : "0",
        pick_money: input.codAmount ?? 0,
        value: orderValue,
        pick_option: input.pickOption ?? "cod",
        note: input.note,
        pick_date: input.pickDate,
        total_weight: totalWeight,
        total_box: input.items.length,
        ...payload,
      },
    };
  }
}
