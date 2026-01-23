/**
 * Shared DTO types cho Order domain
 * Các types được sử dụng chung trong nhiều DTO và use cases
 */

/**
 * Shipping address type - Địa chỉ giao hàng
 * Dùng cho input từ client (không có validation decorators)
 */
export interface ShippingAddress {
  address?: string;
  provinceId?: string;
  districtId?: string;
  wardId?: string;
  country?: string;
}

/**
 * Order item DTO type - Chi tiết sản phẩm trong đơn hàng
 * Dùng cho input từ client và internal processing (không có validation decorators)
 */
export interface OrderItemDto {
  title: string;
  subtitle?: string;
  quantity: number;
  price: number;
  discount?: number;
  isGift?: boolean;
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
  imageUrl?: string;
  sku?: string;
  productId?: string;
  variantId?: string;
}

/**
 * Order totals response DTO - Tổng các khoản của đơn hàng
 * Dùng cho response khi tính toán totals
 */
export interface OrderTotalsDto {
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  totalAmount: number;
}
