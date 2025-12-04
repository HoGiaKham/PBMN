/**
 * Base provider metadata - Mỗi provider sẽ extend và định nghĩa metadata riêng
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
 * Payload để tạo vận đơn (Generic với provider metadata)
 */
export interface CreateShipmentPayload<TMetadata extends BaseProviderMetadata = BaseProviderMetadata> {
  orderId: string;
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
  };

  // Địa chỉ lấy hàng
  pick: {
    name: string;
    address: string;
    province: string; // providerAddressId từ address-mapping
    district: string; // providerAddressId từ address-mapping
    ward: string; // providerAddressId từ address-mapping
    phone: string;
  };

  codAmount?: number;
  codFailedAmount?: number;
  isFreeShip?: boolean;
  transport?: string; // 'fly' | 'road' | 'standard'
  pickOption?: string; // 'cod'
  pickDate?: string; // YYYY-MM-DD
  note?: string;

  // Metadata của provider (token, shopId, serviceTypeId, etc)
  // Mỗi provider sẽ định nghĩa type riêng cho metadata
  providerMetadata?: TMetadata;

  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;
}

