export interface CreateShipmentPayload {
  orderId: string;
  items: Array<{
    name: string;
    quantity: number;
    weight: number;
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
  transport?: string;       // 'fly' | 'road' | 'standard'
  pickOption?: string;      // 'cod'
  pickDate?: string;        // YYYY-MM-DD
  note?: string;

  gamSolutions?: number[];

  // Thông tin xác thực vendor (ghi đè hoặc fetch từ config)
  token?: string;
  clientSource?: string;
}

export interface ShipmentResult {
  trackingCode: string;  // mã vận đơn
  fee?: number;
  raw?: any;             // vendor raw response (optional)
}

export interface TrackingResult {
  status: string;
  raw?: any;
}

export interface CancelResult {
  success: boolean;
  raw?: any;
}

export interface FeeResult {
  fee: number;
  raw?: any;
}

export interface ShippingProviderPort {
  /** Mã định danh của hãng vận chuyển: 'ghtk', 'ghn', 'vtp'... */
  readonly code: string;

  /** Tạo vận đơn */
  createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult>;

  /** Lấy trạng thái vận đơn */
  getTrackingStatus?(trackingCode: string, options?: any): Promise<TrackingResult>;

  /** Hủy vận đơn */
  cancelShipment?(trackingCode: string, options?: any): Promise<CancelResult>;

  /** Tra cứu phí */
  calculateFee?(payload: any): Promise<FeeResult>;
}
