import {
  OrderType,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  ShippingMethod,
  ShippingProvider,
} from "@/lib/shared/enums/order.enums";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "@/lib/shared/enums/customer.enums";

export interface OrderItem {
  id: string;
  orderId: string;
  title: string;
  subtitle?: string;
  quantity: number;
  price: number;
  total: number;
  imageUrl?: string;
  sku?: string;
  productId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingAddress {
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface Customer {
  id: string;
  name: string;
  source: CustomerSource;
  type: CustomerType;
  status: CustomerStatus;
  psid?: string;
  zaloId?: string;
  email?: string;
  phones?: string[];
  addresses?: Array<{
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    isDefault?: boolean;
  }>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: number;  
  orderType: OrderType;
  conversationId?: string;
  sourcePlatformId?: string;
  externalOrderId?: string;
  customerId: string;
  customer?: Customer;
  orderStatus: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paidAmount: number;
  paidAt?: string;
  shippingAddress?: ShippingAddress;
  shippingMethod: ShippingMethod;
  shippingProvider?: ShippingProvider;
  trackingNumber?: string;
  estimatedDeliveryDate?: string;
  actualDeliveryDate?: string;
  notes?: string;
  customerNote?: string;
  cancelReason?: string;
  confirmedAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  createdBy?: number;
  creator?: {
    id: number;
    username: string;
    fullName?: string;
  };
  updatedBy?: number;
  updater?: {
    id: number;
    username: string;
    fullName?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderItemDto {
  title: string;
  subtitle?: string;
  quantity: number;
  price: number;
  imageUrl?: string;
  sku?: string;
  productId?: string;
}

export interface CreateOrderDto {
  orderType?: OrderType;
  conversationId?: string;
  sourcePlatformId?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  items: CreateOrderItemDto[];
  discount?: number;
  shippingFee?: number;
  tax?: number;
  freeShipping?: boolean;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  shippingAddress?: ShippingAddress;
  shippingMethod?: ShippingMethod;
  shippingProvider?: ShippingProvider;
  notes?: string;
  customerNote?: string;
}

export interface UpdateOrderDto extends Partial<CreateOrderDto> {
  orderStatus?: OrderStatus;
  trackingNumber?: string;
  cancelReason?: string;
}

