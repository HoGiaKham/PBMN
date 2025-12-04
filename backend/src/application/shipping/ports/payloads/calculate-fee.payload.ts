/**
 * Payload để tính phí vận chuyển
 */
export interface CalculateFeePayload {
  // ============ ĐỊA CHỈ NGUỒN (FROM) ============
  // providerAddressId từ address-mapping
  fromProvinceId?: string;
  fromDistrictId?: string;
  fromWardId?: string;

  // Provider IDs cụ thể (nếu cần override)
  fromDistrictIdProvider?: number | string;
  fromWardCodeProvider?: string;

  // ============ ĐỊA CHỈ ĐÍCH (TO) ============
  // providerAddressId từ address-mapping
  toProvinceId?: string;
  toDistrictId?: string;
  toWardId?: string;

  // Provider IDs cụ thể (nếu cần override)
  toDistrictIdProvider?: number | string;
  toWardCodeProvider?: string;

  // ============ THÔNG TIN ĐƠN HÀNG ============
  weight: number; // Tổng weight (gram) - nếu không có items
  length?: number; // cm
  width?: number; // cm
  height?: number; // cm

  // Items (nếu có items thì sẽ tính weight từ items)
  items?: Array<{
    name: string;
    quantity: number;
    height?: number;
    weight?: number;
    length?: number;
    width?: number;
  }>;

  // ============ THÔNG TIN DỊCH VỤ ============
  serviceId?: number;
  serviceTypeId?: number | null;
  insuranceValue?: number;
  codFailedAmount?: number;
  coupon?: string | null;

  // ============ CONFIG ============
  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;

  // ============ AUTH ============
  // Thông tin xác thực vendor (ghi đè hoặc fetch từ config)
  token?: string;
  shopId?: string; // GHN shop ID
}

