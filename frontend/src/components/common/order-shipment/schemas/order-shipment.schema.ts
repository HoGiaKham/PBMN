import { z } from "zod"
import { isValidVietnamesePhone } from "@/lib/shared/utils/phone-validation"
import { ShippingProvider } from "@/lib/shared/enums/order.enums"

/**
 * Schema cho item trong shipment
 */
export const shipmentItemSchema = z.object({
  id: z.string(),
  title: z.string().min(1, "Tên sản phẩm không được để trống"),
  sku: z.string().optional().default(""),
  quantity: z.number().min(1, "Số lượng tối thiểu là 1").default(1),
  price: z.number().min(0, "Đơn giá phải lớn hơn hoặc bằng 0").default(0),
  weight: z.number().min(1, "Cân nặng tối thiểu là 1 gram").default(100),
  length: z.number().min(1, "Chiều dài tối thiểu là 1 cm").default(10),
  width: z.number().min(1, "Chiều rộng tối thiểu là 1 cm").default(10),
  height: z.number().min(1, "Chiều cao tối thiểu là 1 cm").default(10),
  orderItemId: z.string().nullish(), // Link đến OrderItem gốc (nếu có) - chấp nhận string | null | undefined
})

/**
 * Schema chính cho Order Shipment Form - Khớp với backend DTO
 */
export const orderShipmentSchema = z.object({
  // Shipping Provider - để xác định có cần configId hay không
  shippingProvider: z.enum(Object.values(ShippingProvider) as [ShippingProvider, ...ShippingProvider[]]).optional(),

  // Shipping Config
  // Nếu là INTERNAL thì không cần configId, còn lại thì bắt buộc
  configId: z.string().default(""),

  // COD amounts - top level fields
  codAmount: z.number().min(0, "Số tiền COD phải lớn hơn hoặc bằng 0").default(0),
  codFailedAmount: z
    .number()
    .min(0, "Số tiền COD thất bại phải lớn hơn hoặc bằng 0")
    .default(50000),

  // Items
  items: z.array(shipmentItemSchema).min(1, "Vui lòng thêm ít nhất một sản phẩm").default([]),

  // Customer - Thông tin người nhận (khớp với CustomerDto)
  customer: z
    .object({
      name: z.string().min(1, "Vui lòng nhập tên người nhận").default(""),
      phone: z
        .string()
        .min(1, "Vui lòng nhập số điện thoại")
        .refine((phone) => isValidVietnamesePhone(phone), {
          message:
            "Số điện thoại không đúng định dạng. Vui lòng nhập số điện thoại Việt Nam hợp lệ (10 số bắt đầu bằng 0, hoặc 9 số bắt đầu bằng 3-9)",
        })
        .default(""),
      address: z.string().min(1, "Vui lòng nhập địa chỉ chi tiết").default(""),
      provinceId: z.string().min(1, "Vui lòng chọn tỉnh/thành phố").default(""), // internalId (UUID nội bộ)
      districtId: z.string().min(1, "Vui lòng chọn quận/huyện").default(""), // internalId (UUID nội bộ)
      wardId: z.string().min(1, "Vui lòng chọn phường/xã").default(""), // internalId (UUID nội bộ)
      hamlet: z.string().optional().default(""),
      providerProvinceId: z.string().optional().default(""), // providerAddressId từ address-mapping
      providerDistrictId: z.string().optional().default(""), // providerAddressId từ address-mapping
      providerWardId: z.string().optional().default(""), // providerAddressId từ address-mapping
    })
    .default({
      name: "",
      phone: "",
      address: "",
      provinceId: "",
      districtId: "",
      wardId: "",
      hamlet: "",
      providerProvinceId: "",
      providerDistrictId: "",
      providerWardId: "",
    }),

  // Pick - Thông tin lấy hàng (khớp với PickDto)
  pick: z
    .object({
      name: z.string().default(""),
      phone: z
        .string()
        .refine((phone) => !phone || phone.trim() === "" || isValidVietnamesePhone(phone), {
          message:
            "Số điện thoại không đúng định dạng. Vui lòng nhập số điện thoại Việt Nam hợp lệ (10 số bắt đầu bằng 0, hoặc 9 số bắt đầu bằng 3-9)",
        })
        .default(""),
      address: z.string().default(""),
      // New fields (structured IDs)
      provinceId: z.string().optional().default(""), // internalId (UUID nội bộ)
      districtId: z.string().optional().default(""), // internalId (UUID nội bộ)
      wardId: z.string().optional().default(""), // internalId (UUID nội bộ)
      providerProvinceId: z.string().optional().default(""), // providerAddressId từ address-mapping
      providerDistrictId: z.string().optional().default(""), // providerAddressId từ address-mapping
      providerWardId: z.string().optional().default(""), // providerAddressId từ address-mapping
    })
    .default({
      name: "",
      phone: "",
      address: "",
      provinceId: "",
      districtId: "",
      wardId: "",
      providerProvinceId: "",
      providerDistrictId: "",
      providerWardId: "",
    }),

  // Provider Config - Metadata riêng từng provider
  providerConfig: z
    .object({
      shopId: z.string().default(""),
    })
    .default({ shopId: "" }),

  // Notes
  note: z.string().optional().default(""),
}).superRefine((data, ctx) => {
  // Nếu không phải INTERNAL thì configId phải có giá trị
  if (data.shippingProvider !== ShippingProvider.INTERNAL && (!data.configId || data.configId.trim() === "")) {
    ctx.addIssue({
      code: "custom",
      message: "Vui lòng chọn cấu hình vận chuyển",
      path: ["configId"],
    })
  }
})

export type OrderShipmentFormData = z.infer<typeof orderShipmentSchema>
export type ShipmentItemFormData = z.infer<typeof shipmentItemSchema>
