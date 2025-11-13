export interface SendReceiptTemplateDto {
  psid: string
  conversationId: string
  channelId: string
  recipient_name: string
  order_number: string
  currency: string
  payment_method?: string
  summary: {
    total_cost: number
    subtotal?: number
    shipping_cost?: number
    total_tax?: number
  }
  elements: Array<{
    title: string
    quantity: number
    price: number
    subtitle?: string
    image_url?: string
  }>
  address?: {
    street_1?: string
    street_2?: string
    city?: string
    postal_code?: string
    state?: string
    country?: string
  }
}


