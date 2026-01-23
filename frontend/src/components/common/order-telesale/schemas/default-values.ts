import { PaymentMethod, type ShippingProvider } from "@/lib/shared/enums/order.enums"
import type { Order } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { mapArrayOrDefault, mapOrDefault } from "@/lib/server/map.util"
import type { OrderFormSchema } from "./order-form.schema"

/**
 * Build default values từ Order
 */
function buildDefaultValuesFromOrder(order: Order): OrderFormSchema {
  return {
    name: order.customer?.name || "",
    phone: order.customerPhone || order.customer?.phones?.[0]?.national || "",
    email: order.customer?.email || "",
    customerId: order.customerId || null,
    customerTaxCode: order.customerTaxCode || undefined,
    disableGenerateInvoice: order.disableGenerateInvoice || false,
    addressLine: order.shippingAddressLine || order.shippingAddress?.address || "",
    provinceId: order.shippingProvinceId || "",
    districtId: order.shippingDistrictId || "",
    wardId: order.shippingWardId || "",
    country: order.shippingCountry || order.shippingAddress?.country || "VN",
    items: mapArrayOrDefault(
      order.items,
      (item) => {
        // Validate item trước khi map
        if (!item || typeof item !== "object" || !item.id) {
          return null
        }
        return {
          id: item.id,
          productId: item.productId || "",
          variantId: item.variantId || "",
          title: item.title || "",
          subtitle: item.subtitle || "",
          quantity: item.quantity || 1,
          price: item.price || 0,
          discount: item.discount || 0,
          isGift: !!item.isGift,
          weight: item.weight ?? undefined,
          length: item.length ?? undefined,
          width: item.width ?? undefined,
          height: item.height ?? undefined,
        }
      },
      [],
    ).filter((item): item is NonNullable<typeof item> => item !== null),
    discount: order.discount || 0,
    shippingFee: order.shippingFee || 0,
    paymentMethod: order.paymentMethod || PaymentMethod.COD,
    codAmount: order.codAmount || 0,
    paidAmount: order.paidAmount || 0,
    shippingProvider: (order.currentShipment?.shippingProvider ||
      order.lastShipment?.shippingProvider) as ShippingProvider | undefined,
    shippingConfigId:
      order.currentShipment?.metadata?.configId || order.lastShipment?.metadata?.configId || "",
    providerConfig: {
      shopId: order.currentShipment?.metadata?.shopId || order.lastShipment?.metadata?.shopId || "",
    },
    pickName: "",
    pickPhone: "",
    pickAddress: "",
    pickProvinceId: "",
    pickDistrictId: "",
    pickWardId: "",
    pickProviderProvinceId: "",
    pickProviderDistrictId: "",
    pickProviderWardId: "",
    customerNote: order.customerNote || "",
    // Khi có order, không hiển thị internalNotesText (sẽ dùng API để thêm note)
    internalNotesText: "",
    assignedUserId: order.assignedUserId || null,
    isUrgent: order.isUrgent || false,
  }
}

/**
 * Build default values từ Task
 */
function buildDefaultValuesFromTask(
  task: TelesalesTask,
  propCustomerId?: string | null,
): OrderFormSchema {
  const taskPhoneVariants = flattenPhoneNumberVariants(task.phones)
  const taskPhone =
    task.phone ||
    taskPhoneVariants[0] ||
    task.customer?.phones?.[0]?.national ||
    task.customer?.phones?.[0]?.international ||
    ""

  return {
    name: task.customerName || task.customer?.name || "",
    phone: taskPhone,
    email: task.customer?.email || "",
    customerId: propCustomerId || task.customerId || null,
    customerTaxCode: undefined,
    disableGenerateInvoice: false,
    addressLine: task?.order?.shippingAddress?.address || "",
    provinceId: "",
    districtId: "",
    wardId: "",
    country: task?.order?.shippingAddress?.country || "VN",
    items: [
      {
        id: Date.now().toString(),
        productId: "",
        variantId: "",
        title: "",
        subtitle: "",
        quantity: 1,
        price: 0,
        discount: 0,
        isGift: false,
      },
    ],
    discount: Number(task?.order?.discount) || 0,
    // Nếu có order thì lấy từ order, nếu không thì set mặc định
    shippingFee: task?.order ? Number(task?.order?.shippingFee) || 0 : 0,
    paymentMethod: task?.order?.paymentMethod || PaymentMethod.COD,
    codAmount: task?.order?.codAmount || 0,
    paidAmount: task?.order?.paidAmount || 0,
    shippingProvider: undefined as ShippingProvider | undefined,
    shippingConfigId: "",
    providerConfig: { shopId: "" },
    pickName: "",
    pickPhone: "",
    pickAddress: "",
    pickProvinceId: "",
    pickDistrictId: "",
    pickWardId: "",
    pickProviderProvinceId: "",
    pickProviderDistrictId: "",
    pickProviderWardId: "",
    customerNote: task?.order?.customerNote || "",
    internalNotesText: "",
    assignedUserId: task?.order?.assignedUserId || null,
    isUrgent: task?.order?.isUrgent || false,
  }
}

/**
 * Build empty default values
 */
function getEmptyDefaultValues(propCustomerId?: string | null): OrderFormSchema {
  return {
    name: "",
    phone: "",
    email: "",
    customerId: propCustomerId || null,
    customerTaxCode: "",
    disableGenerateInvoice: false,
    addressLine: "",
    provinceId: "",
    districtId: "",
    wardId: "",
    country: "VN",
    items: [
      {
        id: Date.now().toString(),
        productId: "",
        variantId: "",
        title: "",
        subtitle: "",
        quantity: 1,
        price: 0,
        discount: 0,
        isGift: false,
      },
    ],
    discount: 0,
    shippingFee: 0,
    paymentMethod: PaymentMethod.COD,
    codAmount: 0,
    paidAmount: 0,
    shippingProvider: undefined as ShippingProvider | undefined,
    shippingConfigId: "",
    providerConfig: { shopId: "" },
    pickName: "",
    pickPhone: "",
    pickAddress: "",
    pickProvinceId: "",
    pickDistrictId: "",
    pickWardId: "",
    pickProviderProvinceId: "",
    pickProviderDistrictId: "",
    pickProviderWardId: "",
    customerNote: "",
    internalNotesText: "",
    assignedUserId: null,
    isUrgent: false,
  }
}

/**
 * Build default values từ order, task hoặc empty
 * Ưu tiên: order > task > empty
 */
export function buildOrderFormDefaultValues(
  order?: Order | null,
  task?: TelesalesTask,
  propCustomerId?: string | null,
): OrderFormSchema {
  if (order) {
    return buildDefaultValuesFromOrder(order)
  }
  if (task) {
    return buildDefaultValuesFromTask(task, propCustomerId)
  }
  return getEmptyDefaultValues(propCustomerId)
}
