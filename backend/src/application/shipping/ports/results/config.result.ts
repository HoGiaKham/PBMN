/**
 * Shop information from provider
 */
export interface ProviderShop {
  id: string;
  name: string;
  phone: string;
  address?: string;
  wardId: string;
  districtId: string;
  provinceId?: string;
  status: number;
}

/**
 * Service type from provider
 */
export interface ServiceType {
  id: number;
  name: string;
  description?: string;
}

/**
 * Kết quả lấy cấu hình provider
 */
export interface ConfigResult {
  shops?: ProviderShop[];
  serviceTypes?: ServiceType[];
  message?: string;
  raw?: any; // vendor raw response (optional)
}

