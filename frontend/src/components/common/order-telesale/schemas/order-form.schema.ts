import { z } from "zod"
import { PaymentMethod, ShippingProvider } from "@/lib/shared/enums/order.enums"

// Extract enum values for Zod schema
const paymentMethodValues = Object.values(PaymentMethod) as [PaymentMethod, ...PaymentMethod[]]

/**
 * Validation schema cho số điện thoại Việt Nam
 * Hỗ trợ các format:
 * - 0xxxxxxxxx (10 số: 0 + 9 số)
 * - +84xxxxxxxxx hoặc 84xxxxxxxxx (9 số sau prefix)
 * - xxxxxxxxx (9 số bắt đầu bằng 3-9)
 */
const vietnamesePhoneSchema = z
  .string()
  .min(1, "Vui lòng nhập số điện thoại")
  .refine(
    (phone) => {
      if (!phone) return false

      // Loại bỏ khoảng trắng, dấu gạch ngang, dấu chấm
      const sanitized = phone.replace(/[\s\-.]/g, "")

      // Kiểm tra các pattern hợp lệ cho số điện thoại Việt Nam
      const patterns = [
        /^0[3-9][0-9]{8}$/, // 0xxxxxxxxx (10 số: 0 + số bắt đầu 3-9 + 8 số)
        /^(\+84|84)[3-9][0-9]{8}$/, // +84xxxxxxxxx hoặc 84xxxxxxxxx (9 số sau prefix, bắt đầu 3-9)
        /^[3-9][0-9]{8}$/, // xxxxxxxxx (9 số bắt đầu bằng 3-9)
      ]

      return patterns.some((pattern) => pattern.test(sanitized))
    },
    {
      message:
        "Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam (ví dụ: 0988888888, +84988888888)",
    },
  )

/**
 * Schema cho OrderItem trong form
 * OrderItem là item trong đơn hàng, có thể được tạo từ Product hoặc nhập tay
 */
export const orderItemSchema = z.object({
  id: z.string(), // Client-side ID
  productId: z.string().optional(), // ID của Product được chọn (nếu có)
  variantId: z.string().optional(), // ID của Variant được chọn (nếu có)
  title: z.string().min(1, "Vui lòng nhập tên sản phẩm"),
  subtitle: z.string(), // Mô tả/category
  // Cho phép nhận string số từ input và ép về number
  quantity: z.coerce.number().min(1, "Số lượng phải lớn hơn 0"),
  price: z.coerce.number().min(0, "Giá không được âm"),
  discount: z.coerce.number().min(0, "Giảm giá không được âm").default(0), // Giảm giá trên từng sản phẩm
  isGift: z.boolean(), // Có phải hàng tặng kèm không
  // Dimensions (optional)
  weight: z.coerce.number().min(0, "Khối lượng không được âm").optional(),
  length: z.coerce.number().min(0, "Chiều dài không được âm").optional(),
  width: z.coerce.number().min(0, "Chiều rộng không được âm").optional(),
  height: z.coerce.number().min(0, "Chiều cao không được âm").optional(),
})

/**
 * Schema chính cho order form
 */
export const orderFormSchema = z.object({
  // Customer info
  name: z.string().min(1, "Vui lòng nhập tên khách hàng"),
  phone: vietnamesePhoneSchema,
  email: z.union([z.string().email("Email không hợp lệ"), z.literal("")]).default(""),
  customerId: z.string().nullable().optional(),
  customerTaxCode: z.string().nullable().optional(), // Mã số thuế của khách hàng
  disableGenerateInvoice: z.boolean().default(false), // Vô hiệu hóa tự động tạo hóa đơn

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
      (items) =>
        items.some((item) => item.productId && item.title && item.quantity > 0 && item.price >= 0),
      "Vui lòng thêm ít nhất 1 sản phẩm hợp lệ",
    ),

  // Payment (cho phép nhận string số rồi ép về number)
  discount: z.coerce.number().min(0, "Giảm giá không được âm").default(0),
  shippingFee: z.coerce.number().min(0, "Phí vận chuyển không được âm").default(0),
  codAmount: z.coerce.number().min(0, "Số tiền COD không được âm").default(0),
  paidAmount: z.coerce.number().min(0, "Số tiền đã thanh toán không được âm").default(0),
  paymentMethod: z.enum(paymentMethodValues).default(PaymentMethod.COD),

  // Shipping Provider (optional - chỉ dùng khi có shipment)
  shippingProvider: z.nativeEnum(ShippingProvider).optional(),
  // Shipping Config (optional - chỉ dùng cho external providers)
  shippingConfigId: z.string().optional().default(""),
  providerConfig: z
    .object({
      shopId: z.string().optional().default(""),
      serviceTypeId: z.number().optional(),
    })
    .optional()
    .default({ shopId: "" }),

  // Pick address fields (optional - chỉ dùng khi tạo shipment)
  pickName: z.string().optional().default(""),
  pickPhone: z.string().optional().default(""),
  pickAddress: z.string().optional().default(""),
  pickProvinceId: z.string().optional().default(""),
  pickDistrictId: z.string().optional().default(""),
  pickWardId: z.string().optional().default(""),
  pickProviderProvinceId: z.string().optional().default(""),
  pickProviderDistrictId: z.string().optional().default(""),
  pickProviderWardId: z.string().optional().default(""),

  // Notes
  customerNote: z.string().default(""),
  // Internal notes text (string) - sẽ convert thành internalNotes array khi submit
  internalNotesText: z.string().default(""),

  // Assigned User
  assignedUserId: z.string().nullable().optional(),

  // Is Urgent
  isUrgent: z.boolean().default(false),
})

export type OrderFormSchema = z.infer<typeof orderFormSchema>
