/**
 * GHN Provider Response Types
 */
export interface GHNShop {
  _id: number;
  name: string;
  status: number;
  phone?: string;
  address?: string;
}

export interface GHNShopsResponse {
  code: number;
  message: string;
  data: {
    last_offset: number;
    shops: GHNShop[];
  };
}

/**
 * GHTK Provider Response Types
 */
export interface GHTKShop {
  id: string;
  name: string;
  status: number;
}

export interface GHTKShopsResponse {
  success: boolean;
  message: string;
  data?: GHTKShop[];
}

/**
 * ViettelPost Provider Response Types
 */
export interface VTPShop {
  id: string;
  name: string;
  status: number;
}

export interface VTPShopsResponse {
  success: boolean;
  message: string;
  data?: VTPShop[];
}

/**
 * Common provider shop type for frontend
 */
export interface ProviderShop {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  status?: number;
}

/**
 * Service type structure
 */
export interface ServiceType {
  id: number;
  name: string;
  description?: string;
}

/**
 * Template structure for accounting providers (e.g., MISA invoice templates)
 */
export interface AccountingTemplate {
  id: string;
  name: string;
  metadata: Record<string, any>;
}

/**
 * Provider config gateway response
 */
export interface ProviderConfigGateway {
  shops?: ProviderShop[];
  serviceTypes?: ServiceType[];
  templates?: AccountingTemplate[]; // For accounting providers (MISA, etc.)
  message?: string;
}
