import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";

export class CreateOrderMapper {
  /**
   * Map CreateShipmentPayload sang format GHN API
   * 
   * Format GHN yêu cầu:
   * - to_district_id: number (district ID của GHN)
   * - to_ward_code: string (ward code của GHN)
   * - from_district_id: number (district ID của GHN)  
   * - from_ward_code: string (ward code của GHN)
   */
  static toGHN(input: CreateShipmentPayload) {
    // Lấy providerAddressId từ customer và pick
    const toDistrictId = input.customer.providerDistrictId || input.customer.districtId;
    const toWardCode = input.customer.providerWardId || input.customer.wardId;
    // const fromDistrictId = input.pick.district; // providerAddressId từ frontend
    // const fromWardCode = input.pick.ward; // providerAddressId từ frontend

    // Tính tổng kích thước từ items hoặc dùng default
    const totalWeight = input.items.reduce((sum, item) => sum + (item.weight || 0) * item.quantity, 0);
    const firstItem = input.items[0];
    // Sử dụng kích thước từ item đầu tiên nếu có, nếu không dùng default
    const itemDimensions = firstItem && firstItem.length && firstItem.width && firstItem.height
      ? { length: firstItem.length, width: firstItem.width, height: firstItem.height }
      : { length: 20, width: 20, height: 20 };

    return {
      payment_type_id: input.codAmount && input.codAmount > 0 ? 2 : 1, // 1: Người gửi trả, 2: Người nhận trả
      note: input.note || null,
      service_type_id: 2,
      required_note: "CHOXEMHANGKHONGTHU", // Có thể config
      // from_name: input.pick.name,
      // from_phone: input.pick.phone,
      // from_address: input.pick.address,
      // from_ward_code: String(fromWardCode),
      // from_district_id: typeof fromDistrictId === 'number' ? fromDistrictId : parseInt(String(fromDistrictId)) || 0,
      to_name: input.customer.name,
      to_phone: input.customer.phone,
      to_address: input.customer.address,
      to_ward_code: String(toWardCode),
      to_district_id: toDistrictId,
      cod_amount: input.codAmount,
      cod_failed_amount: input.codFailedAmount,
      weight: totalWeight,
      length: itemDimensions.length,
      width: itemDimensions.width,
      height: itemDimensions.height,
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
