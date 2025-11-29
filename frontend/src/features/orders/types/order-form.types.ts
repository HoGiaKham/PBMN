import type { Order } from "./order.types"
import type { UseOrderFormOptions } from "@/components/common/order-form/types"

export interface OrderFormProps {
  /** Order hiện tại (nếu đang edit) */
  order?: Order | null
  /** Initial data để populate form */
  initialData?: UseOrderFormOptions["initialData"]
  /** Customer ID (nếu đã biết) */
  customerId?: string | null
  /** Callback khi submit thành công */
  onSuccess?: (order: Order) => void
  /** Callback khi cancel */
  onCancel?: () => void
  /** Phone numbers available */
  phoneNumbers?: string[]
  /** Available products list (optional - nếu không có thì user nhập tay) */
  availableProducts?: Array<{
    id: string
    name: string
    price?: number
    unit?: string
    category?: { name: string }
  }>
}

