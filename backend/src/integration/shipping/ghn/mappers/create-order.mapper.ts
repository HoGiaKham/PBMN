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
   * 
   * Nếu payload có internal address IDs, cần map qua AddressMapperService trước
   */
  static toGHN(input: CreateShipmentPayload & {
    toDistrictId?: number | string;
    toWardCode?: string;
    fromDistrictId?: number | string;
    fromWardCode?: string;
  }) {
    // Sử dụng mapped IDs nếu có, fallback về district/ward từ payload (có thể là tên hoặc ID)
    const toDistrictId = input.toDistrictId || input.customer.district;
    const toWardCode = input.toWardCode || input.customer.ward;
    const fromDistrictId = input.fromDistrictId || input.pick.district;
    const fromWardCode = input.fromWardCode || input.pick.ward;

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
      required_note: "CHOXEMHANGKHONGTHU", // Có thể config
      from_name: input.pick.name,
      from_phone: input.pick.phone,
      from_address: input.pick.address,
      from_ward_code: String(fromWardCode),
      from_district_id: typeof fromDistrictId === 'number' ? fromDistrictId : parseInt(String(fromDistrictId)) || 0,
      to_name: input.customer.name,
      to_phone: input.customer.phone,
      to_address: input.customer.address,
      to_ward_code: String(toWardCode),
      to_district_id: typeof toDistrictId === 'number' ? toDistrictId : parseInt(String(toDistrictId)) || 0,
      cod_amount: input.codAmount || 0,
      content: input.note || "",
      weight: totalWeight,
      length: itemDimensions.length,
      width: itemDimensions.width,
      height: itemDimensions.height,
      items: input.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        weight: item.weight || 0,
        length: item.length || 20,
        width: item.width || 20,
        height: item.height || 20,
        code: item.sku || "",
      })),
    };
  }
}
