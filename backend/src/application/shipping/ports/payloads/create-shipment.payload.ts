import { BaseProviderMetadata } from "./provider-metadata.payload";

/**
 * Payload để tạo vận đơn (Generic với provider metadata)
 */
export interface CreateShipmentPayload<
  TMetadata extends BaseProviderMetadata = BaseProviderMetadata,
> {
  orderId: string;
  orderNumber: string;
  items: Array<{
    title: string;
    quantity: number;
    price: number;
    total: number;
    weight: number; // gram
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
    phone: string;
    address: string;
    provinceId?: string; // ID nội bộ (UUID)
    districtId?: string; // ID nội bộ (UUID)
    wardId?: string; // ID nội bộ (UUID)
    providerProvinceId?: string; // Provider province ID (tên cho GHTK, số cho GHN/VTP)
    providerDistrictId?: string; // Provider district ID (tên cho GHTK, số cho GHN/VTP)
    providerWardId?: string; // Provider ward ID (tên cho GHTK, số cho GHN/VTP)
  };

  codAmount?: number;
  codFailedAmount?: number;
  isFreeShip?: boolean;
  // transport?: string; // 'fly' | 'road' | 'standard'
  // pickOption?: string; // 'cod'
  // pickDate?: string; // YYYY-MM-DD
  note?: string;

  // Metadata của provider (token, shopId, serviceTypeId, etc)
  // Mỗi provider sẽ định nghĩa type riêng cho metadata
  providerMetadata?: TMetadata;

  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;
}
