/**
 * Payload để tạo vận đơn
 */
export interface CreateShipmentPayload {
  orderId: string;
  items: Array<{
    name: string;
    quantity: number;
    weight: number;
    length?: number; // Chiều dài (cm)
    width?: number; // Chiều rộng (cm)
    height?: number; // Chiều cao (cm)
    sku?: string;
  }>;

  customer: {
    name: string;
    phone: string;
    address: string;
    province: string;
    district: string;
    ward: string;
    hamlet?: string;
  };

  pick: {
    name: string;
    address: string;
    province: string;
    district: string;
    ward: string;
    phone: string;
  };

  codAmount?: number;
  isFreeShip?: boolean;
  transport?: string; // 'fly' | 'road' | 'standard'
  pickOption?: string; // 'cod'
  pickDate?: string; // YYYY-MM-DD
  note?: string;

  gamSolutions?: number[];

  // Thông tin xác thực vendor (ghi đè hoặc fetch từ config)
  token?: string;
  shopId?: string; // GHN shop ID - được truyền từ payload
  clientSource?: string;

  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;
}

