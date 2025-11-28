export interface CalculateFeeDto {
  pickProvince: string;
  pickDistrict: string;
  pickWard: string;
  province: string;
  district: string;
  ward: string;
  weight: number;
  value?: number;
  transport?: string;
  token?: string;
  clientSource?: string;
}

