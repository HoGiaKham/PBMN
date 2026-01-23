import type { CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import { OrderType, PaymentMethod, ShippingMethod } from "@/lib/shared/enums/order.enums"

interface FormData {
  name: string
  phone: string
  email: string
  customerTaxCode?: string
  disableGenerateInvoice?: boolean
  address?: string // Legacy field - có thể có hoặc không
  addressLine: string // Structured address line
  provinceId?: string
  districtId?: string
  wardId?: string
  country: string
  products: Array<{
    id: string
    productId?: string
    title: string
    subtitle: string
    quantity: number
    price: number
    discount?: number
    isGift?: boolean
    weight?: number
    length?: number
    width?: number
    height?: number
  }>
  discount: number
  shippingFee: number
  paymentMethod: PaymentMethod
  codAmount?: number
  paidAmount?: number
  customerNote: string
  internalNotes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }>
  assignedUserId?: string | null
  isUrgent?: boolean
  // Pick address fields (optional)
  pickName?: string
  pickPhone?: string
  pickAddress?: string
  pickProvinceId?: string
  pickDistrictId?: string
  pickWardId?: string
  pickProviderProvinceId?: string
  pickProviderDistrictId?: string
  pickProviderWardId?: string
}

interface CreateParams {
  formData: FormData
  conversationId?: string
  sourcePlatformId?: string
  customerId?: string
  channelId?: string
  taskId?: string // Telesales task ID
  orderType?: OrderType
  providerId?: string // Provider ID (cho customer metadata)
  assignedUserId?: string | null
  // Shipment data (optional)
  shipmentData?: {
    shippingProvider: string
    shippingMethod: string
    configId?: string
    shopId?: string
    serviceTypeId?: number
    providerProvinceId?: string
    providerDistrictId?: string
    providerWardId?: string
    shipmentItems: Array<{
      title: string
      quantity: number
      price: number
      weight?: number
      length?: number
      width?: number
      height?: number
      sku?: string
      productId?: string
      orderItemId?: string
    }>
  }
}

interface UpdateParams {
  formData: FormData
  customerId?: string
  assignedUserId?: string | null
  // Shipment data (optional)
  shipmentData?: {
    shippingProvider: string
    shippingMethod: string
    configId?: string
    shopId?: string
    serviceTypeId?: number
    providerProvinceId?: string
    providerDistrictId?: string
    providerWardId?: string
    shipmentItems: Array<{
      title: string
      quantity: number
      price: number
      weight?: number
      length?: number
      width?: number
      height?: number
      sku?: string
      productId?: string
      orderItemId?: string
    }>
  }
}

/**
 * Format form data thành CreateOrderDto
 * Đảm bảo tất cả types đúng
 */
export function formatCreateOrderDto({
  formData,
  conversationId,
  sourcePlatformId,
  customerId,
  channelId,
  taskId,
  orderType = OrderType.INBOX,
  providerId,
  assignedUserId,
  shipmentData,
}: CreateParams): CreateOrderDto {
  const {
    name,
    phone,
    email,
    customerTaxCode,
    disableGenerateInvoice,
    addressLine,
    provinceId,
    districtId,
    wardId,
    country,
    products,
    discount,
    shippingFee,
    paymentMethod,
    codAmount,
    paidAmount,
    customerNote,
    pickName,
    pickPhone,
    pickAddress,
    pickProvinceId,
    pickDistrictId,
    pickWardId,
    pickProviderProvinceId,
    pickProviderDistrictId,
    pickProviderWardId,
  } = formData

  // Filter valid products
  const validProducts = products.filter(
    (p) => p.productId && p.title && p.quantity > 0 && p.price >= 0,
  )

  return {
    orderType,
    conversationId: conversationId,
    sourcePlatformId,
    customerId,
    channelId,
    taskId,
    providerId,
    customerName: name,
    customerPhone: phone,
    customerEmail: email || undefined,
    customerTaxCode: customerTaxCode || undefined,
    disableGenerateInvoice: disableGenerateInvoice || false,
    items: validProducts.map((p) => ({
      productId: p.productId,
      variantId: (p as any).variantId || undefined,
      title: p.title,
      subtitle: p.subtitle || undefined,
      quantity: Number(p.quantity),
      price: Number(p.price),
      isGift: p.isGift || false,
      weight: p.weight !== undefined && p.weight !== null ? Number(p.weight) : undefined,
      length: p.length !== undefined && p.length !== null ? Number(p.length) : undefined,
      width: p.width !== undefined && p.width !== null ? Number(p.width) : undefined,
      height: p.height !== undefined && p.height !== null ? Number(p.height) : undefined,
    })),
    discount: Number(discount),
    shippingFee: Number(shippingFee),
    paymentMethod,
    ...(codAmount !== undefined && codAmount !== null ? { codAmount: Number(codAmount) } : {}),
    ...(paidAmount !== undefined && paidAmount !== null ? { paidAmount: Number(paidAmount) } : {}),
    shippingAddressLine: addressLine || undefined,
    shippingProvinceId: provinceId || undefined,
    shippingDistrictId: districtId || undefined,
    shippingWardId: wardId || undefined,
    shippingCountry: country || "VN",
    shippingMethod: ShippingMethod.STANDARD,
    customerNote: customerNote || undefined,
    ...(formData.internalNotes && formData.internalNotes.length > 0
      ? { internalNotes: formData.internalNotes }
      : {}),
    ...(assignedUserId !== undefined && assignedUserId !== null ? { assignedUserId } : {}),
    ...(formData.assignedUserId !== undefined && formData.assignedUserId !== null
      ? { assignedUserId: formData.assignedUserId }
      : {}),
    ...(formData.isUrgent !== undefined ? { isUrgent: formData.isUrgent } : {}),
    // Pick address fields (nếu có)
    ...(pickName && { pickName }),
    ...(pickPhone && { pickPhone }),
    ...(pickAddress && { pickAddress }),
    ...(pickProvinceId && { pickProvinceId }),
    ...(pickDistrictId && { pickDistrictId }),
    ...(pickWardId && { pickWardId }),
    ...(pickProviderProvinceId && { pickProviderProvinceId }),
    ...(pickProviderDistrictId && { pickProviderDistrictId }),
    ...(pickProviderWardId && { pickProviderWardId }),
    // Shipment data (nếu có)
    ...(shipmentData && {
      shippingProvider: shipmentData.shippingProvider as any,
      shippingMethod: shipmentData.shippingMethod as any,
      ...(shipmentData.configId && { configId: shipmentData.configId }),
      shopId: shipmentData.shopId,
      serviceTypeId: shipmentData.serviceTypeId,
      providerProvinceId: shipmentData.providerProvinceId,
      providerDistrictId: shipmentData.providerDistrictId,
      providerWardId: shipmentData.providerWardId,
      shipmentItems: shipmentData.shipmentItems,
    }),
  }
}

/**
 * Format form data thành UpdateOrderDto
 * Đảm bảo tất cả types đúng
 */
export function formatUpdateOrderDto({
  formData,
  customerId,
  assignedUserId,
  shipmentData,
}: UpdateParams): UpdateOrderDto {
  const {
    name,
    phone,
    email,
    customerTaxCode,
    disableGenerateInvoice,
    addressLine,
    provinceId,
    districtId,
    wardId,
    country,
    products,
    discount,
    shippingFee,
    paymentMethod,
    codAmount,
    paidAmount,
    customerNote,
    pickName,
    pickPhone,
    pickAddress,
    pickProvinceId,
    pickDistrictId,
    pickWardId,
    pickProviderProvinceId,
    pickProviderDistrictId,
    pickProviderWardId,
  } = formData

  // Filter valid products
  const validProducts = products.filter(
    (p) => p.productId && p.title && p.quantity > 0 && p.price >= 0,
  )

  return {
    ...(customerId && { customerId }),
    customerName: name,
    customerPhone: phone,
    customerEmail: email,
    customerTaxCode: customerTaxCode,
    disableGenerateInvoice: disableGenerateInvoice,
    items: validProducts.map((p) => ({
      productId: p.productId,
      variantId: (p as any).variantId || undefined,
      title: p.title,
      subtitle: p.subtitle || undefined,
      quantity: Number(p.quantity),
      price: Number(p.price),
      ...(p.discount !== undefined && p.discount !== null ? { discount: Number(p.discount) } : {}),
      isGift: p.isGift || false,
      weight: p.weight !== undefined && p.weight !== null ? Number(p.weight) : undefined,
      length: p.length !== undefined && p.length !== null ? Number(p.length) : undefined,
      width: p.width !== undefined && p.width !== null ? Number(p.width) : undefined,
      height: p.height !== undefined && p.height !== null ? Number(p.height) : undefined,
    })),
    discount: Number(discount),
    shippingFee: Number(shippingFee),
    paymentMethod,
    ...(codAmount !== undefined && codAmount !== null ? { codAmount: Number(codAmount) } : {}),
    ...(paidAmount !== undefined && paidAmount !== null ? { paidAmount: Number(paidAmount) } : {}),
    shippingAddressLine: addressLine || undefined,
    shippingProvinceId: provinceId || undefined,
    shippingDistrictId: districtId || undefined,
    shippingWardId: wardId || undefined,
    shippingCountry: country || "VN",
    shippingMethod: ShippingMethod.STANDARD,
    customerNote: customerNote || undefined,
    // Khi update, không gửi internalNotes (chỉ dùng API riêng để thêm note)
    ...(assignedUserId !== undefined && assignedUserId !== null ? { assignedUserId } : {}),
    ...(formData.assignedUserId !== undefined && formData.assignedUserId !== null
      ? { assignedUserId: formData.assignedUserId }
      : {}),
    ...(formData.isUrgent !== undefined ? { isUrgent: formData.isUrgent } : {}),
    // Pick address fields (nếu có)
    ...(pickName && { pickName }),
    ...(pickPhone && { pickPhone }),
    ...(pickAddress && { pickAddress }),
    ...(pickProvinceId && { pickProvinceId }),
    ...(pickDistrictId && { pickDistrictId }),
    ...(pickWardId && { pickWardId }),
    ...(pickProviderProvinceId && { pickProviderProvinceId }),
    ...(pickProviderDistrictId && { pickProviderDistrictId }),
    ...(pickProviderWardId && { pickProviderWardId }),
    // Shipment data (nếu có)
    ...(shipmentData && {
      shippingProvider: shipmentData.shippingProvider as any,
      shippingMethod: shipmentData.shippingMethod as any,
      ...(shipmentData.configId && { configId: shipmentData.configId }),
      shopId: shipmentData.shopId,
      serviceTypeId: shipmentData.serviceTypeId,
      providerProvinceId: shipmentData.providerProvinceId,
      providerDistrictId: shipmentData.providerDistrictId,
      providerWardId: shipmentData.providerWardId,
      shipmentItems: shipmentData.shipmentItems.map((item) => ({
        title: item.title,
        quantity: Number(item.quantity),
        price: Number(item.price),
        weight: item.weight !== undefined && item.weight !== null ? Number(item.weight) : 0,
        length: item.length !== undefined && item.length !== null ? Number(item.length) : 0,
        width: item.width !== undefined && item.width !== null ? Number(item.width) : 0,
        height: item.height !== undefined && item.height !== null ? Number(item.height) : 0,
        sku: item.sku,
        productId: item.productId,
        orderItemId: item.orderItemId,
      })),
    }),
  }
}
