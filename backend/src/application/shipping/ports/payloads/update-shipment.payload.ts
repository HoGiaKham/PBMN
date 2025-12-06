/**
 * Base provider metadata - Mỗi provider sẽ extend và định nghĩa metadata riêng
 * Giống với CreateShipmentPayload để đảm bảo tính nhất quán
 */
export interface BaseProviderMetadata {
  [key: string]: any;
}

/**
 * GHN Provider Metadata
 */
export interface GHNProviderMetadata extends BaseProviderMetadata {
  token: string;
  shopId: string; // GHN shop ID
  serviceTypeId?: number; // GHN service type (2: standard, 5: express)
}

/**
 * GHTK Provider Metadata
 */
export interface GHTKProviderMetadata extends BaseProviderMetadata {
  token?: string;
}

/**
 * ViettelPost Provider Metadata
 */
export interface VTPProviderMetadata extends BaseProviderMetadata {
  token?: string;
}

/**
 * Payload để cập nhật vận đơn (Generic với provider metadata)
 * Giống với CreateShipmentPayload nhưng có thêm trackingCode/orderCode để identify shipment
 */
export interface UpdateShipmentPayload<TMetadata extends BaseProviderMetadata = BaseProviderMetadata> {
  // Tracking code hoặc order code của shipment cần update
  trackingCode: string; // GHN order_code, GHTK label_id, VTP tracking_code

  orderId: string; // Internal order ID

  items: Array<{
    title: string;
    quantity: number;
    price: number;
    total: number;
    weight: number;
    length?: number; // Chiều dài (cm)
    width?: number; // Chiều rộng (cm)
    height?: number; // Chiều cao (cm)
    sku?: string;
    code?: string; // Product code (GHN)
    name?: string; // Product name (GHN)
    category?: {
      level1?: string;
      level2?: string;
      level3?: string;
    };
  }>;

  // Thông tin khách hàng & địa chỉ giao hàng
  customer: {
    name: string;
    phone: string;
    address: string;
    provinceId: string; // internalId (UUID nội bộ)
    districtId: string; // internalId (UUID nội bộ)
    wardId: string; // internalId (UUID nội bộ)
    hamlet?: string;
    providerProvinceId?: string; // providerAddressId từ address-mapping
    providerDistrictId?: string; // providerAddressId từ address-mapping
    providerWardId?: string; // providerAddressId từ address-mapping
    // GHN specific fields
    to_ward_code?: string; // GHN ward code
    to_district_id?: number; // GHN district ID
  };

  // Địa chỉ lấy hàng
  pick: {
    name: string;
    address: string;
    province: string; // providerAddressId từ address-mapping
    district: string; // providerAddressId từ address-mapping
    ward: string; // providerAddressId từ address-mapping
    phone: string;
    // GHN specific fields
    from_ward_code?: string; // GHN ward code
    pick_station_id?: number; // GHN pick station ID
  };

  // Địa chỉ trả hàng (GHN specific)
  return?: {
    phone: string;
    address: string;
    districtId: number; // GHN district ID
    wardCode: string; // GHN ward code
  };

  codAmount?: number;
  codFailedAmount?: number;
  isFreeShip?: boolean;
  transport?: string; // 'fly' | 'road' | 'standard'
  pickOption?: string; // 'cod'
  pickDate?: string; // YYYY-MM-DD
  pickShift?: Array<number>; // GHN pick shift IDs
  note?: string;
  content?: string; // GHN content field
  requiredNote?: string; // GHN required_note: CHOTHUHANG, CHOXEMHANGKHONGTHU, KHONGCHOXEMHANG
  clientOrderCode?: string; // GHN client_order_code (external order code)
  insuranceValue?: number; // GHN insurance_value (0-5.000.000)
  coupon?: string; // GHN coupon code
  paymentTypeId?: number; // GHN payment_type_id (1: Shop, 2: Buyer)

  // Metadata của provider (token, shopId, serviceTypeId, etc)
  // Mỗi provider sẽ định nghĩa type riêng cho metadata
  providerMetadata?: TMetadata;

  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;
}
