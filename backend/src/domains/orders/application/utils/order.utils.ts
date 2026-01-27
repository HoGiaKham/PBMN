/**
 * Utility functions cho Order domain
 * Chứa các hàm xử lý nghiệp vụ chung được sử dụng trong nhiều use cases
 */

import {
  ShippingAddress,
  OrderItemDto,
  OrderTotalsDto,
} from "../dto/order-shared.dto";

/**
 * Normalized shipping address type
 */
export interface NormalizedShippingAddress {
  addressLine?: string;
  provinceId?: string;
  districtId?: string;
  wardId?: string;
  providerProvinceId?: string;
  providerDistrictId?: string;
  providerWardId?: string;
  country: string;
}

/**
 * Order item type (common for create and update)
 * Internal type cho calculations - chỉ có các field cần thiết cho tính toán
 */
export interface OrderItem {
  weight?: number | null;
  quantity: number;
  price: number;
  discount?: number;
  isGift?: boolean;
}

/**
 * Existing order item type (for preserving values in update)
 */
export interface ExistingOrderItem {
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
}

/**
 * Order item entity data type
 */
export interface OrderItemEntityData {
  orderId: string;
  title: string;
  subtitle?: string;
  quantity: number;
  price: number;
  total: number;
  discount: number;
  imageUrl?: string;
  sku?: string;
  productId?: string;
  variantId?: string;
  isGift: boolean;
  weight: number;
  length: number;
  width: number;
  height: number;
}

// Re-export OrderTotalsDto as OrderTotals for backward compatibility
export type OrderTotals = OrderTotalsDto;

/**
 * Calculate total weight - tính tổng trọng lượng của đơn hàng
 * @param items - Danh sách items của đơn hàng
 * @returns Tổng trọng lượng (gram), hoặc undefined nếu không có items
 */
export function calculateTotalWeight(items?: OrderItem[]): number | undefined {
  if (!items || items.length === 0) {
    return undefined;
  }

  return items.reduce((sum, item) => {
    const itemWeight = typeof item.weight === "number" ? item.weight : 0;
    return sum + itemWeight * (item.quantity || 0);
  }, 0);
}

/**
 * Normalize shipping address - chuẩn hóa địa chỉ giao hàng
 * Xử lý cả object shippingAddress hoặc các field riêng lẻ
 * @param shippingAddress - Object địa chỉ giao hàng
 * @param addressLine - Địa chỉ dòng (nếu không có trong object)
 * @param provinceId - ID tỉnh/thành phố
 * @param districtId - ID quận/huyện
 * @param wardId - ID phường/xã
 * @param providerProvinceId - ID tỉnh/thành phố từ provider (optional)
 * @param providerDistrictId - ID quận/huyện từ provider (optional)
 * @param providerWardId - ID phường/xã từ provider (optional)
 * @param country - Quốc gia (mặc định: "VN")
 * @returns Normalized shipping address hoặc null
 */
export function normalizeShippingAddress(
  shippingAddress?: ShippingAddress,
  addressLine?: string,
  provinceId?: string,
  districtId?: string,
  wardId?: string,
  providerProvinceId?: string,
  providerDistrictId?: string,
  providerWardId?: string,
  country?: string,
): NormalizedShippingAddress | null {
  const normalizePart = (value?: string | null) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  };

  // Nếu có shippingAddress object, ưu tiên dùng nó
  if (shippingAddress) {
    return {
      addressLine: normalizePart(shippingAddress.address),
      provinceId: shippingAddress.provinceId || undefined,
      districtId: shippingAddress.districtId || undefined,
      wardId: shippingAddress.wardId || undefined,
      providerProvinceId: normalizePart(providerProvinceId),
      providerDistrictId: normalizePart(providerDistrictId),
      providerWardId: normalizePart(providerWardId),
      country: normalizePart(shippingAddress.country) || "VN",
    };
  }

  // Nếu không có shippingAddress object, dùng các field riêng lẻ
  if (addressLine || provinceId || districtId || wardId) {
    return {
      addressLine: normalizePart(addressLine),
      provinceId: provinceId || undefined,
      districtId: districtId || undefined,
      wardId: wardId || undefined,
      providerProvinceId: normalizePart(providerProvinceId),
      providerDistrictId: normalizePart(providerDistrictId),
      providerWardId: normalizePart(providerWardId),
      country: normalizePart(country) || "VN",
    };
  }

  return null;
}

/**
 * Normalize dimension - chuẩn hóa kích thước (weight, length, width, height)
 * @param value - Giá trị cần normalize
 * @param existingValue - Giá trị hiện có (để preserve nếu value không hợp lệ)
 * @returns Giá trị đã normalize (number hoặc 0)
 */
export function normalizeDimension(
  value?: number | null,
  existingValue?: number | null,
): number {
  if (typeof value === "number" && !Number.isNaN(value)) {
    return value;
  }
  // Nếu có existing value, preserve nó thay vì set về 0
  if (typeof existingValue === "number" && !Number.isNaN(existingValue)) {
    return existingValue;
  }
  return 0;
}

/**
 * Normalize dimension (simple version) - không preserve existing value
 * Dùng cho create order khi không có existing value
 * @param value - Giá trị cần normalize
 * @returns Giá trị đã normalize (number hoặc 0)
 */
export function normalizeDimensionSimple(value?: number | null): number {
  if (typeof value === "number" && !Number.isNaN(value)) {
    return value;
  }
  return 0;
}

/**
 * Calculate subtotal - tính tổng tiền sản phẩm (không tính quà tặng, đã trừ giảm giá từng sản phẩm)
 * @param items - Danh sách items của đơn hàng
 * @returns Tổng tiền sản phẩm (subtotal)
 */
export function calculateSubtotal(items: OrderItem[]): number {
  if (!items || items.length === 0) {
    return 0;
  }

  return items.reduce((sum, item) => {
    if (item.isGift) {
      return sum;
    }
    const itemDiscount = item.discount || 0;
    return sum + item.quantity * item.price - itemDiscount;
  }, 0);
}

/**
 * Calculate order totals - tính tổng các khoản của đơn hàng
 * Dùng cho create order (dùng default 0 nếu không có giá trị)
 * @param subtotal - Tổng tiền sản phẩm (đã trừ discount từng item)
 * @param discount - Giảm giá của toàn bộ đơn hàng (optional, default: 0)
 * @param shippingFee - Phí vận chuyển (optional, default: 0)
 * @param tax - Thuế (optional, default: 0)
 * @returns Object chứa các giá trị đã tính toán
 */
export function calculateOrderTotals(
  subtotal: number,
  discount?: number,
  shippingFee?: number,
  tax?: number,
): OrderTotalsDto {
  const finalDiscount = discount || 0;
  const finalShippingFee = shippingFee || 0;
  const finalTax = tax || 0;
  const totalAmount = subtotal - finalDiscount + finalShippingFee + finalTax;

  return {
    subtotal,
    discount: finalDiscount,
    shippingFee: finalShippingFee,
    tax: finalTax,
    totalAmount,
  };
}

/**
 * Calculate order totals from items - tính tổng các khoản từ items và các tham số
 * Dồn logic tính subtotal và totals thành 1 hàm
 * @param items - Danh sách items của đơn hàng (mỗi item có thể có discount riêng)
 * @param discount - Giảm giá của toàn bộ đơn hàng (optional, default: 0)
 * @param shippingFee - Phí vận chuyển (optional, default: 0)
 * @param tax - Thuế (optional, default: 0)
 * @returns Object chứa các giá trị đã tính toán
 */
export function calculateOrderTotalsFromItems(
  items: OrderItem[],
  discount?: number,
  shippingFee?: number,
  tax?: number,
): OrderTotalsDto {
  const subtotal = calculateSubtotal(items);
  return calculateOrderTotals(
    subtotal,
    discount,
    shippingFee,
    tax,
  );
}

/**
 * Map order item DTO to entity data - chuyển đổi item DTO sang entity data
 * Hỗ trợ cả create (không có existingItem) và update (có existingItem để preserve values)
 * @param item - Item DTO từ request
 * @param orderId - ID của order
 * @param existingItem - Item hiện có (optional, dùng cho update để preserve wlh)
 * @returns Entity data để tạo OrderItemEntity
 */
export function mapItemDtoToEntityData(
  item: OrderItemDto,
  orderId: string,
  existingItem?: ExistingOrderItem | null,
): OrderItemEntityData {
  // Tính discount: mặc định 0 nếu không có
  const discount = item.discount || 0;
  
  // Tính total: nếu là gift thì 0, ngược lại (quantity * price) - discount
  const total = item.isGift ? 0 : item.quantity * item.price - discount;

  // Nếu có existingItem, preserve wlh từ existing nếu không có giá trị mới
  // Nếu không có existingItem, dùng normalizeDimensionSimple
  const weight = existingItem
    ? normalizeDimension(item.weight, existingItem.weight)
    : normalizeDimensionSimple(item.weight);
  const length = existingItem
    ? normalizeDimension(item.length, existingItem.length)
    : normalizeDimensionSimple(item.length);
  const width = existingItem
    ? normalizeDimension(item.width, existingItem.width)
    : normalizeDimensionSimple(item.width);
  const height = existingItem
    ? normalizeDimension(item.height, existingItem.height)
    : normalizeDimensionSimple(item.height);

  return {
    orderId,
    title: item.title,
    subtitle: item.subtitle,
    quantity: item.quantity,
    price: item.price,
    total,
    discount,
    imageUrl: item.imageUrl,
    sku: item.sku,
    productId: item.productId,
    variantId: item.variantId,
    isGift: item.isGift || false,
    weight,
    length,
    width,
    height,
  };
}

/**
 * Generate temporary tracking number - tạo tracking number tạm thời
 * Format: TEMP-{orderNumber}-{ddmmyyhhmmss}
 * @param orderNumber - Số đơn hàng
 * @returns Temporary tracking number string
 */
export function generateTempTrackingNumber(orderNumber: number): string {
  const now = new Date();
  const formattedDate = [
    String(now.getDate()).padStart(2, "0"), // dd
    String(now.getMonth() + 1).padStart(2, "0"), // mm
    String(now.getFullYear()).slice(-2), // yy
    String(now.getHours()).padStart(2, "0"), // hh
    String(now.getMinutes()).padStart(2, "0"), // mm
    String(now.getSeconds()).padStart(2, "0"), // ss
  ].join("");

  return `TEMP-${orderNumber}-${formattedDate}`;
}

/**
 * Validate shipping address for shipment - kiểm tra địa chỉ giao hàng đầy đủ cho shipment
 * @param shippingDestination - Địa chỉ giao hàng đã normalize (đã có provider fields)
 * @throws Error nếu thiếu thông tin địa chỉ bắt buộc
 */
export function validateShippingAddressForShipment(
  shippingDestination: NormalizedShippingAddress | null,
): void {
  if (!shippingDestination) {
    throw new Error("Shipping destination is required");
  }

  if (!shippingDestination.addressLine) {
    throw new Error("Shipping address line is required");
  }

  // Kiểm tra provinceId: ưu tiên providerProvinceId, nếu không có thì dùng từ shippingDestination
  const finalProvinceId =
    shippingDestination.providerProvinceId || shippingDestination.provinceId;
  if (!finalProvinceId) {
    throw new Error(
      "Province ID is required (providerProvinceId or shippingProvinceId)",
    );
  }

  // Kiểm tra districtId: ưu tiên providerDistrictId, nếu không có thì dùng từ shippingDestination
  const finalDistrictId =
    shippingDestination.providerDistrictId || shippingDestination.districtId;
  if (!finalDistrictId) {
    throw new Error(
      "District ID is required (providerDistrictId or shippingDistrictId)",
    );
  }

  // Kiểm tra wardId: ưu tiên providerWardId, nếu không có thì dùng từ shippingDestination
  const finalWardId =
    shippingDestination.providerWardId || shippingDestination.wardId;
  if (!finalWardId) {
    throw new Error("Ward ID is required (providerWardId or shippingWardId)");
  }
}

/**
 * Validate customer info for shipment - kiểm tra thông tin khách hàng cho shipment
 * @param customerName - Tên khách hàng
 * @param customerPhone - Số điện thoại khách hàng
 * @param addressLine - Địa chỉ chi tiết
 * @throws Error nếu thiếu hoặc không hợp lệ
 */
export function validateCustomerInfoForShipment(
  customerName?: string,
  customerPhone?: string,
  addressLine?: string,
): void {
  if (!customerName || !customerName.trim()) {
    throw new Error("Customer name is required");
  }

  if (!customerPhone || !customerPhone.trim()) {
    throw new Error("Customer phone is required");
  }

  // Validate phone format (Vietnamese phone number)
  const sanitizedPhone = customerPhone.replace(/[\s\-.]/g, "");
  const phonePatterns = [
    /^0[3-9][0-9]{8}$/, // 0xxxxxxxxx (10 số: 0 + số bắt đầu 3-9 + 8 số)
    /^(\+84|84)[3-9][0-9]{8}$/, // +84xxxxxxxxx hoặc 84xxxxxxxxx (9 số sau prefix, bắt đầu 3-9)
    /^[3-9][0-9]{8}$/, // xxxxxxxxx (9 số bắt đầu bằng 3-9)
  ];

  const isValidPhone = phonePatterns.some((pattern) =>
    pattern.test(sanitizedPhone),
  );
  if (!isValidPhone) {
    throw new Error(
      "Customer phone format is invalid. Please provide a valid Vietnamese phone number (e.g., 0988888888, +84988888888)",
    );
  }

  if (!addressLine || !addressLine.trim()) {
    throw new Error("Shipping address line is required");
  }
}

/**
 * Check if shipment can be created/updated - kiểm tra điều kiện tạo/cập nhật shipment
 * INTERNAL provider không cần configId
 * @param shippingProvider - Nhà vận chuyển
 * @param configId - ID cấu hình tích hợp (không bắt buộc cho INTERNAL)
 * @param shippingDestination - Địa chỉ giao hàng đã normalize
 * @param shipmentItems - Danh sách items trong shipment
 * @returns true nếu đủ điều kiện để tạo/cập nhật shipment
 */
export function canCreateOrUpdateShipment(
  shippingProvider?: string | null,
  configId?: string | null,
  shippingDestination?: NormalizedShippingAddress | null,
  shipmentItems?: unknown[] | null,
): boolean {
  if (
    !shippingProvider ||
    !shippingDestination ||
    !shipmentItems ||
    shipmentItems.length === 0
  ) {
    return false;
  }

  // INTERNAL không cần configId
  if (shippingProvider === "internal") {
    return true;
  }

  // Các provider khác cần configId
  return !!configId;
}
