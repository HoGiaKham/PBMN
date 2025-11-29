import { z } from "zod"
import { PaymentMethod } from "@/lib/shared/enums/order.enums"

// Extract enum values for Zod schema
const paymentMethodValues = Object.values(PaymentMethod) as [PaymentMethod, ...PaymentMethod[]]

/**
 * Schema cho OrderItem trong form
 * OrderItem là item trong đơn hàng, có thể được tạo từ Product hoặc nhập tay
 */
export const orderItemSchema = z.object({
  id: z.string(), // Client-side ID
  productId: z.string().optional(), // ID của Product được chọn (nếu có)
  title: z.string().min(1, "Vui lòng nhập tên sản phẩm"),
  subtitle: z.string(), // Mô tả/category
  // Cho phép nhận string số từ input và ép về number
  quantity: z.coerce.number().min(1, "Số lượng phải lớn hơn 0"),
  price: z.coerce.number().min(0, "Giá không được âm"),
  isGift: z.boolean(), // Có phải hàng tặng kèm không
  // Dimensions (optional)
  weight: z.coerce.number().min(0, "Khối lượng không được âm").optional(),
  length: z.coerce.number().min(0, "Chiều dài không được âm").optional(),
  width: z.coerce.number().min(0, "Chiều rộng không được âm").optional(),
  height: z.coerce.number().min(0, "Chiều cao không được âm").optional(),
})

/**
 * @deprecated Use orderItemSchema instead
 */
export const orderFormProductItemSchema = orderItemSchema

/**
 * Schema chính cho order form
 */
export const orderFormSchema = z.object({
  // Customer info
  name: z.string().min(1, "Vui lòng nhập tên khách hàng"),
  phone: z.string().min(1, "Vui lòng nhập số điện thoại"),
  email: z
    .string()
    .refine((val) => !val || z.string().email().safeParse(val).success, {
      message: "Email không hợp lệ",
    })
    .default(""),
  customerId: z.string().nullable().optional(),

  // Address
  addressLine: z.string().min(1, "Vui lòng nhập địa chỉ chi tiết"),
  provinceId: z.string().min(1, "Vui lòng chọn tỉnh/thành phố"),
  districtId: z.string().min(1, "Vui lòng chọn quận/huyện"),
  wardId: z.string().min(1, "Vui lòng chọn phường/xã"),
  country: z.string().default("VN"),

  // Order Items
  items: z
    .array(orderItemSchema)
    .min(1, "Vui lòng thêm ít nhất 1 sản phẩm")
    .refine(
      (items) => items.some((item) => item.productId && item.title && item.quantity > 0 && item.price >= 0),
      "Vui lòng thêm ít nhất 1 sản phẩm hợp lệ",
    ),

  // Payment (cho phép nhận string số rồi ép về number)
  discount: z.coerce.number().min(0, "Giảm giá không được âm").default(0),
  shippingFee: z.coerce.number().min(0, "Phí vận chuyển không được âm").default(0),
  freeShipping: z.boolean().default(false),
  paymentMethod: z.enum(paymentMethodValues).default(PaymentMethod.COD),

  // Notes
  notes: z.string().default(""),
  customerNote: z.string().default(""),
})

export type OrderFormSchema = z.infer<typeof orderFormSchema>

