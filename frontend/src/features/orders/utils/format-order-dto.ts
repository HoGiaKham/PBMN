import { CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import { OrderType, PaymentMethod, ShippingMethod } from "@/lib/shared/enums/order.enums"

interface FormData {
  name: string
  phone: string
  email: string
  street1: string
  street2: string
  city: string
  state: string
  postalCode: string
  country: string
  products: Array<{
    id: string
    title: string
    subtitle: string
    quantity: number
    price: number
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
  orderType?: OrderType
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
  orderType = OrderType.INBOX,
}: CreateParams): CreateOrderDto {
  const {
    name,
    phone,
    email,
    street1,
    street2,
    city,
    state,
    postalCode,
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
  const validProducts = products.filter((p) => p.title && p.quantity > 0 && p.price >= 0)

  return {
    orderType,
    conversationId: conversationId,
    sourcePlatformId,
    customerId,
    channelId,
    customerName: name,
    customerPhone: phone,
    customerEmail: email || undefined,
    items: validProducts.map((p) => ({
      title: p.title,
      subtitle: p.subtitle || undefined,
      quantity: Number(p.quantity),
      price: Number(p.price),
    })),
    discount: Number(discount),
    shippingFee: Number(freeShipping ? 0 : shippingFee),
    freeShipping,
    paymentMethod,
    shippingAddress: street1
      ? {
          street1,
          street2: street2 || undefined,
          city: city || undefined,
          state: state || undefined,
          postalCode: postalCode || undefined,
          country,
        }
      : undefined,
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
    street1,
    street2,
    city,
    state,
    postalCode,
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
  const validProducts = products.filter((p) => p.title && p.quantity > 0 && p.price >= 0)

  return {
    ...(customerId && { customerId }),
    customerName: name,
    customerPhone: phone,
    customerEmail: email || undefined,
    items: validProducts.map((p) => ({
      title: p.title,
      subtitle: p.subtitle || undefined,
      quantity: Number(p.quantity),
      price: Number(p.price),
    })),
    discount: Number(discount),
    shippingFee: Number(freeShipping ? 0 : shippingFee),
    freeShipping,
    paymentMethod,
    shippingAddress: street1
      ? {
          street1,
          street2: street2 || undefined,
          city: city || undefined,
          state: state || undefined,
          postalCode: postalCode || undefined,
          country,
        }
      : undefined,
    shippingMethod: ShippingMethod.STANDARD,
    notes: notes || undefined,
    customerNote: customerNote || undefined,
  }
}
