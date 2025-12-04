export interface CalculateFeeDto {
  fromDistrictId: number;
  fromWardCode: string;
  toDistrictId: number;
  toWardCode: string;
  weight: number;
  serviceTypeId?: number | null;
  serviceId?: number;
  insuranceValue?: number;
  codFailedAmount?: number;
  coupon?: string | null;
  token?: string;
  shopId?: string;
  // Kích thước đơn hàng (cm)
  height?: number;
  length?: number;
  width?: number;
  // Danh sách items (nếu có)
  items?: Array<{
    title: string;
    quantity: number;
    height?: number;
    weight?: number;
    length?: number;
    width?: number;
  }>;
}

