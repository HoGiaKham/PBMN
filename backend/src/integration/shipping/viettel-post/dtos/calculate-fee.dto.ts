export interface CalculateFeeDto {
  fromProvince: string;
  fromDistrict: string;
  fromWard: string;
  toProvince: string;
  toDistrict: string;
  toWard: string;
  weight: number;
  codAmount?: number;
  token?: string;
}

