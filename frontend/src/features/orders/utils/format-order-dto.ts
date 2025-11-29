import { CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import { OrderType, PaymentMethod, ShippingMethod } from "@/lib/shared/enums/order.enums"

interface FormData {
  name: string
  phone: string
  email: string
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
    isGift?: boolean
    weight?: number
    length?: number
    width?: number
    height?: number
  }>
  discount: number
  shippingFee: number
  freeShipping: boolean
  paymentMethod: PaymentMethod
  notes: string
  customerNote: string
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
}

interface UpdateParams {
  formData: FormData
  customerId?: string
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
}: CreateParams): CreateOrderDto {
  const {
    name,
    phone,
    email,
    addressLine,
    provinceId,
    districtId,
    wardId,
    country,
    products,
    discount,
    shippingFee,
    freeShipping,
    paymentMethod,
    notes,
    customerNote,
  } = formData

  // Filter valid products
  const validProducts = products.filter((p) => p.productId && p.title && p.quantity > 0 && p.price >= 0)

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
    items: validProducts.map((p) => ({
      productId: p.productId,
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
    shippingFee: Number(freeShipping ? 0 : shippingFee),
    freeShipping,
    paymentMethod,
    shippingAddressLine: addressLine || undefined,
    shippingProvinceId: provinceId || undefined,
    shippingDistrictId: districtId || undefined,
    shippingWardId: wardId || undefined,
    shippingCountry: country || "VN",
    shippingMethod: ShippingMethod.STANDARD,
    notes: notes || undefined,
    customerNote: customerNote || undefined,
  }
}

/**
 * Format form data thành UpdateOrderDto
 * Đảm bảo tất cả types đúng
 */
export function formatUpdateOrderDto({ formData, customerId }: UpdateParams): UpdateOrderDto {
  const {
    name,
    phone,
    email,
    addressLine,
    provinceId,
    districtId,
    wardId,
    country,
    products,
    discount,
    shippingFee,
    freeShipping,
    paymentMethod,
    notes,
    customerNote,
  } = formData

  // Filter valid products
  const validProducts = products.filter((p) => p.productId && p.title && p.quantity > 0 && p.price >= 0)

  return {
    ...(customerId && { customerId }),
    customerName: name,
    customerPhone: phone,
    customerEmail: email || undefined,
    items: validProducts.map((p) => ({
      productId: p.productId,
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
    shippingFee: Number(freeShipping ? 0 : shippingFee),
    freeShipping,
    paymentMethod,
    shippingAddressLine: addressLine || undefined,
    shippingProvinceId: provinceId || undefined,
    shippingDistrictId: districtId || undefined,
    shippingWardId: wardId || undefined,
    shippingCountry: country || "VN",
    shippingMethod: ShippingMethod.STANDARD,
    notes: notes || undefined,
    customerNote: customerNote || undefined,
  }
}
