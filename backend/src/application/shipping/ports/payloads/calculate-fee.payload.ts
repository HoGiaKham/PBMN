/**
 * Payload để tính phí vận chuyển
 * Hỗ trợ cả internal address IDs (UUID) và provider-specific IDs
 */
export interface CalculateFeePayload {
  // ============ ĐỊA CHỈ NGUỒN (FROM) ============
  // Option 1: Sử dụng internal address IDs (UUID) - provider sẽ map sang provider IDs
  fromProvinceId?: string;
  fromDistrictId?: string; // Internal UUID
  fromWardId?: string; // Internal UUID

  // Option 2: Sử dụng provider-specific IDs trực tiếp (nếu đã có)
  fromDistrictIdProvider?: number | string;
  fromWardCodeProvider?: string;

  // ============ ĐỊA CHỈ ĐÍCH (TO) ============
  // Option 1: Sử dụng internal address IDs (UUID) - provider sẽ map sang provider IDs
  toProvinceId?: string;
  toDistrictId?: string; // Internal UUID
  toWardId?: string; // Internal UUID

  // Option 2: Sử dụng provider-specific IDs trực tiếp (nếu đã có)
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
  clientSource?: string; // GHTK client source
}

