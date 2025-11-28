export interface CalculateFeeDto {
  fromDistrictId: number;
  fromWardCode: string;
  toDistrictId: number;
  toWardCode: string;
  weight: number;
  serviceTypeId?: number;
  serviceId?: number;
  insuranceValue?: number;
  coupon?: string;
  token?: string;
  shopId?: string;
}

