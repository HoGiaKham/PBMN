import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format GHN API
   *
   * Format GHN yêu cầu:
   * - to_district_id: number (district ID của GHN)
   * - to_ward_code: string (ward code của GHN)
   */
  static toGHN(input: CreateShipmentPayload) {
    // Lấy providerAddressId từ customer và pick
    const toDistrictId = input.customer.providerDistrictId;
    const toWardCode = input.customer.providerWardId;

    // Tính tổng kích thước từ items hoặc dùng default
    const totalWeight = input.items.reduce(
      (sum, item) => sum + (item.weight || 0) * item.quantity,
      0,
    );
    const firstItem = input.items[0];

    return {
      payment_type_id: input.codAmount && input.codAmount > 0 ? 2 : 1, // 1: Người gửi trả, 2: Người nhận trả
      note: input.note || null,
      service_type_id: totalWeight >= 20 * 1000 ? 5 : 2,
      required_note: "CHOXEMHANGKHONGTHU", // Có thể config
      to_name: input.customer.name,
      to_phone: input.customer.phone,
      to_address: input.customer.address,
      to_ward_code: String(toWardCode),
      to_district_id: toDistrictId,
      cod_amount: input.codAmount,
      cod_failed_amount: input.codFailedAmount,
      weight: totalWeight,
      length: firstItem.length,
      width: firstItem.width,
      height: firstItem.height,
      items: input.items.map((item) => ({
        name: item.title,
        quantity: item.quantity,
        weight: item.weight,
        length: item.length,
        width: item.width,
        height: item.height,
        code: item.sku,
      })),
    };
  }
}
