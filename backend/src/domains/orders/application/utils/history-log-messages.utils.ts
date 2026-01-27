/**
 * Utility functions và constants cho các message log của Order History, Shipment History và Webhook History
 * Quản lý tập trung tất cả các message và action types để dễ maintain và thống nhất
 * 
 * Note: OrderHistoryAction enum đã được chuyển sang src/shared/enums/order.enums.ts
 */

/**
 * Enum cho các loại hành động trong shipment history
 */
export enum ShipmentHistoryAction {
  CREATED = "created",
  UPDATED = "updated",
  CANCELLED = "cancelled",
  SENT = "sent",
}

/**
 * Type cho order changes - cấu trúc lưu thay đổi với old và new values
 */
export type OrderChanges = Record<string, { old: any; new: any }>;

/**
 * Type cho shipment changes - cấu trúc lưu thay đổi với old và new values
 */
export type ShipmentChanges = Record<string, { old: any; new: any }>;

/**
 * Format order changes for create - format các thay đổi khi tạo đơn hàng mới
 * Trả về object chứa các field với old = undefined và new = giá trị từ dto
 * @param dto - DTO chứa các giá trị mới
 * @param totals - Order totals đã tính toán (optional, dùng khi có items)
 * @param orderType - Loại đơn hàng
 * @param customerId - ID khách hàng
 * @param isOldCustomer - Khách hàng cũ hay mới
 * @returns Object chứa các thay đổi với format { fieldName: { old: undefined, new: value } }
 */
export function formatOrderChangesForCreate(
  dto: {
    items?: Array<unknown> | null;
    customerId?: string;
    orderStatus?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    codAmount?: number;
    discount?: number;
    shippingFee?: number;
    tax?: number;
    assignedUserId?: string;
    isUrgent?: boolean;
    customerPhone?: string;
    customerTaxCode?: string;
  },
  totals?: {
    totalAmount: number;
  },
  orderType?: string,
  customerId?: string | null,
  isOldCustomer?: boolean,
): OrderChanges {
  const changes: OrderChanges = {};

  // Order Type
  if (orderType) {
    changes.orderType = { old: undefined, new: orderType };
  }

  // Customer ID
  if (customerId) {
    changes.customerId = { old: undefined, new: customerId };
  }

  // Is Old Customer
  if (isOldCustomer !== undefined) {
    changes.isOldCustomer = { old: undefined, new: isOldCustomer };
  }

  // Items count
  if (dto.items && dto.items.length > 0) {
    changes.itemsCount = { old: undefined, new: dto.items.length };
  }

  // Order Status
  if (dto.orderStatus) {
    changes.orderStatus = { old: undefined, new: dto.orderStatus };
  }

  // Payment Status
  if (dto.paymentStatus !== undefined) {
    changes.paymentStatus = { old: undefined, new: dto.paymentStatus };
  }

  // Payment Method
  if (dto.paymentMethod !== undefined) {
    changes.paymentMethod = { old: undefined, new: dto.paymentMethod };
  }

  // COD Amount
  if (dto.codAmount !== undefined) {
    changes.codAmount = { old: undefined, new: dto.codAmount };
  }

  // Total Amount (từ totals nếu có items)
  if (dto.items && dto.items.length > 0 && totals) {
    changes.totalAmount = { old: undefined, new: totals.totalAmount };
  }

  // Discount
  if (dto.discount !== undefined) {
    changes.discount = { old: undefined, new: dto.discount };
  }

  // Shipping Fee
  if (dto.shippingFee !== undefined) {
    changes.shippingFee = { old: undefined, new: dto.shippingFee };
  }

  // Tax
  if (dto.tax !== undefined) {
    changes.tax = { old: undefined, new: dto.tax };
  }

  // Assigned User ID
  if (dto.assignedUserId !== undefined) {
    changes.assignedUserId = { old: undefined, new: dto.assignedUserId || null };
  }

  // Is Urgent
  if (dto.isUrgent !== undefined) {
    changes.isUrgent = { old: undefined, new: dto.isUrgent };
  }

  // Customer Phone
  if (dto.customerPhone !== undefined) {
    changes.customerPhone = { old: undefined, new: dto.customerPhone || null };
  }

  // Customer Tax Code
  if (dto.customerTaxCode !== undefined) {
    changes.customerTaxCode = { old: undefined, new: dto.customerTaxCode || null };
  }

  return changes;
}

/**
 * Format order changes - format các thay đổi giữa order hiện tại và dto
 * Trả về object chứa các field đã thay đổi với old và new values
 * @param order - Order entity hiện tại
 * @param dto - DTO chứa các giá trị mới
 * @param totals - Order totals đã tính toán (optional, dùng khi có items)
 * @returns Object chứa các thay đổi với format { fieldName: { old: value, new: value } }
 */
export function formatOrderChanges(
  order: {
    items?: Array<unknown> | null;
    customerId?: string | null;
    orderStatus: string;
    paymentStatus?: string | null;
    paymentMethod?: string | null;
    codAmount?: number | null;
    totalAmount: number;
    discount: number;
    shippingFee: number;
    tax: number;
    assignedUserId?: string | null;
    isUrgent: boolean;
    customerPhone?: string | null;
    customerTaxCode?: string | null;
  },
  dto: {
    items?: Array<unknown> | null;
    customerId?: string;
    orderStatus?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    codAmount?: number;
    discount?: number;
    shippingFee?: number;
    tax?: number;
    assignedUserId?: string;
    isUrgent?: boolean;
    customerPhone?: string;
    customerTaxCode?: string;
  },
  totals?: {
    totalAmount: number;
  },
): OrderChanges {
  const changes: OrderChanges = {};

  // Items count
  if (dto.items && dto.items.length > 0) {
    const oldItemsCount = order.items?.length || 0;
    const newItemsCount = dto.items.length;
    if (oldItemsCount !== newItemsCount) {
      changes.itemsCount = { old: oldItemsCount, new: newItemsCount };
    }
  }

  // Customer ID
  if (dto.customerId !== undefined && dto.customerId !== order.customerId) {
    changes.customerId = { old: order.customerId, new: dto.customerId };
  }

  // Order Status
  if (
    dto.orderStatus !== undefined &&
    dto.orderStatus !== order.orderStatus
  ) {
    changes.orderStatus = { old: order.orderStatus, new: dto.orderStatus };
  }

  // Payment Status
  if (
    dto.paymentStatus !== undefined &&
    dto.paymentStatus !== order.paymentStatus
  ) {
    changes.paymentStatus = {
      old: order.paymentStatus || null,
      new: dto.paymentStatus,
    };
  }

  // Payment Method
  if (
    dto.paymentMethod !== undefined &&
    dto.paymentMethod !== order.paymentMethod
  ) {
    changes.paymentMethod = {
      old: order.paymentMethod || null,
      new: dto.paymentMethod,
    };
  }

  // COD Amount
  if (dto.codAmount !== undefined && dto.codAmount !== order.codAmount) {
    changes.codAmount = { old: order.codAmount ?? 0, new: dto.codAmount };
  }

  // Total Amount (từ totals nếu có items)
  if (dto.items && dto.items.length > 0 && totals) {
    const newTotalAmount = totals.totalAmount;
    if (order.totalAmount !== newTotalAmount) {
      changes.totalAmount = { old: order.totalAmount, new: newTotalAmount };
    }
  }

  // Discount
  if (dto.discount !== undefined && dto.discount !== order.discount) {
    changes.discount = { old: order.discount, new: dto.discount };
  }

  // Shipping Fee
  if (dto.shippingFee !== undefined && dto.shippingFee !== order.shippingFee) {
    changes.shippingFee = { old: order.shippingFee, new: dto.shippingFee };
  }

  // Tax
  if (dto.tax !== undefined && dto.tax !== order.tax) {
    changes.tax = { old: order.tax, new: dto.tax };
  }

  // Assigned User ID
  if (
    dto.assignedUserId !== undefined &&
    dto.assignedUserId !== order.assignedUserId
  ) {
    changes.assignedUserId = {
      old: order.assignedUserId || null,
      new: dto.assignedUserId || null,
    };
  }

  // Is Urgent
  if (dto.isUrgent !== undefined && dto.isUrgent !== order.isUrgent) {
    changes.isUrgent = { old: order.isUrgent, new: dto.isUrgent };
  }

  // Customer Phone
  if (
    dto.customerPhone !== undefined &&
    dto.customerPhone !== order.customerPhone
  ) {
    changes.customerPhone = {
      old: order.customerPhone || null,
      new: dto.customerPhone || null,
    };
  }

  // Customer Tax Code
  if (
    dto.customerTaxCode !== undefined &&
    dto.customerTaxCode !== order.customerTaxCode
  ) {
    changes.customerTaxCode = {
      old: order.customerTaxCode || null,
      new: dto.customerTaxCode || null,
    };
  }

  return changes;
}

/**
 * Format shipment changes for create - format các thay đổi khi tạo shipment mới
 * Tất cả old values sẽ là undefined
 * @param dto - DTO chứa các giá trị mới
 * @returns Object chứa các thay đổi với format { fieldName: { old: undefined, new: value } }
 */
export function formatShipmentChangesForCreate(
  dto: {
    provider: string;
    configId?: string;
    shippingMethod?: string;
    items?: Array<unknown> | null;
    codAmount?: number;
    note?: string;
    customer?: {
      name?: string;
      phone?: string;
      address?: string;
    };
    pick?: {
      name?: string;
      phone?: string;
      address?: string;
    };
    providerMetadata?: {
      shopId?: string;
    };
  },
): ShipmentChanges {
  const changes: ShipmentChanges = {};

  // Provider
  if (dto.provider) {
    changes.provider = { old: undefined, new: dto.provider };
  }

  // Config ID
  if (dto.configId !== undefined) {
    changes.configId = { old: undefined, new: dto.configId || null };
  }

  // Shop ID
  if (dto.providerMetadata?.shopId !== undefined) {
    changes.shopId = { old: undefined, new: dto.providerMetadata.shopId || null };
  }

  // Items count
  if (dto.items && dto.items.length > 0) {
    changes.itemsCount = { old: undefined, new: dto.items.length };
  }

  // COD Amount
  if (dto.codAmount !== undefined) {
    changes.codAmount = { old: undefined, new: dto.codAmount || null };
  }

  // Shipping Method
  if (dto.shippingMethod !== undefined) {
    changes.shippingMethod = { old: undefined, new: dto.shippingMethod || null };
  }

  // Notes
  if (dto.note !== undefined) {
    changes.notes = { old: undefined, new: dto.note || null };
  }

  // Customer Name
  if (dto.customer?.name !== undefined) {
    changes.customerName = { old: undefined, new: dto.customer.name || null };
  }

  // Customer Phone
  if (dto.customer?.phone !== undefined) {
    changes.customerPhone = { old: undefined, new: dto.customer.phone || null };
  }

  // Customer Address
  if (dto.customer?.address !== undefined) {
    changes.customerAddress = { old: undefined, new: dto.customer.address || null };
  }

  // Pick Name
  if (dto.pick?.name !== undefined) {
    changes.pickName = { old: undefined, new: dto.pick.name || null };
  }

  // Pick Phone
  if (dto.pick?.phone !== undefined) {
    changes.pickPhone = { old: undefined, new: dto.pick.phone || null };
  }

  // Pick Address
  if (dto.pick?.address !== undefined) {
    changes.pickAddress = { old: undefined, new: dto.pick.address || null };
  }

  return changes;
}

/**
 * Format shipment changes - format các thay đổi giữa shipment hiện tại và dto
 * Trả về object chứa các field đã thay đổi với old và new values
 * @param shipment - Shipment entity hiện tại
 * @param dto - DTO chứa các giá trị mới
 * @returns Object chứa các thay đổi với format { fieldName: { old: value, new: value } }
 */
export function formatShipmentChanges(
  shipment: {
    trackingNumber?: string | null;
    shippingProvider?: string | null;
    shippingMethod?: string | null;
    codAmount?: number | null;
    notes?: string | null;
    customer?: {
      name?: string;
      phone?: string;
      address?: string;
    };
    pick?: {
      name?: string;
      phone?: string;
      address?: string;
    };
    metadata?: {
      configId?: string;
      shopId?: string;
    };
    items?: Array<unknown> | null;
  },
  dto: {
    provider?: string;
    configId?: string;
    shippingMethod?: string;
    items?: Array<unknown> | null;
    codAmount?: number;
    note?: string;
    customer?: {
      name?: string;
      phone?: string;
      address?: string;
    };
    pick?: {
      name?: string;
      phone?: string;
      address?: string;
    };
    providerMetadata?: {
      shopId?: string;
    };
  },
): ShipmentChanges {
  const changes: ShipmentChanges = {};

  // Provider
  if (dto.provider !== undefined && dto.provider !== shipment.shippingProvider) {
    changes.provider = {
      old: shipment.shippingProvider || null,
      new: dto.provider,
    };
  }

  // Config ID
  if (dto.configId !== undefined && dto.configId !== shipment.metadata?.configId) {
    changes.configId = {
      old: shipment.metadata?.configId || null,
      new: dto.configId || null,
    };
  }

  // Shop ID
  if (
    dto.providerMetadata?.shopId !== undefined &&
    dto.providerMetadata.shopId !== shipment.metadata?.shopId
  ) {
    changes.shopId = {
      old: shipment.metadata?.shopId || null,
      new: dto.providerMetadata.shopId || null,
    };
  }

  // Items count
  if (dto.items && dto.items.length > 0) {
    const oldItemsCount = shipment.items?.length || 0;
    const newItemsCount = dto.items.length;
    if (oldItemsCount !== newItemsCount) {
      changes.itemsCount = { old: oldItemsCount, new: newItemsCount };
    }
  }

  // COD Amount
  if (dto.codAmount !== undefined && dto.codAmount !== shipment.codAmount) {
    changes.codAmount = {
      old: shipment.codAmount ?? null,
      new: dto.codAmount,
    };
  }

  // Shipping Method
  if (
    dto.shippingMethod !== undefined &&
    dto.shippingMethod !== shipment.shippingMethod
  ) {
    changes.shippingMethod = {
      old: shipment.shippingMethod || null,
      new: dto.shippingMethod,
    };
  }

  // Notes
  if (dto.note !== undefined && dto.note !== shipment.notes) {
    changes.notes = {
      old: shipment.notes || null,
      new: dto.note || null,
    };
  }

  // Customer Name
  if (
    dto.customer?.name !== undefined &&
    dto.customer.name !== shipment.customer?.name
  ) {
    changes.customerName = {
      old: shipment.customer?.name || null,
      new: dto.customer.name || null,
    };
  }

  // Customer Phone
  if (
    dto.customer?.phone !== undefined &&
    dto.customer.phone !== shipment.customer?.phone
  ) {
    changes.customerPhone = {
      old: shipment.customer?.phone || null,
      new: dto.customer.phone || null,
    };
  }

  // Customer Address
  if (
    dto.customer?.address !== undefined &&
    dto.customer.address !== shipment.customer?.address
  ) {
    changes.customerAddress = {
      old: shipment.customer?.address || null,
      new: dto.customer.address || null,
    };
  }

  // Pick Name
  if (dto.pick?.name !== undefined && dto.pick.name !== shipment.pick?.name) {
    changes.pickName = {
      old: shipment.pick?.name || null,
      new: dto.pick.name || null,
    };
  }

  // Pick Phone
  if (
    dto.pick?.phone !== undefined &&
    dto.pick.phone !== shipment.pick?.phone
  ) {
    changes.pickPhone = {
      old: shipment.pick?.phone || null,
      new: dto.pick.phone || null,
    };
  }

  // Pick Address
  if (
    dto.pick?.address !== undefined &&
    dto.pick.address !== shipment.pick?.address
  ) {
    changes.pickAddress = {
      old: shipment.pick?.address || null,
      new: dto.pick.address || null,
    };
  }

  return changes;
}
