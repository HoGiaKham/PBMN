import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetAllOrdersParams extends PaginatedQuery {
  status?: string
  search?: string // Deprecated: giữ lại để backward compatibility
  customerSearch?: string // Tìm kiếm theo tên khách hàng hoặc số điện thoại
  orderSearch?: string // Tìm kiếm theo mã đơn hàng, mã đơn ngoài, hoặc người tạo đơn
  shipmentSearch?: string // Tìm kiếm theo mã vận đơn
  hasShipment?: boolean // true: đã vận đơn, false: chưa vận đơn, undefined: tất cả
  shippingProvider?: string // Filter theo đơn vị vận chuyển
  isPrinted?: boolean // true: đã in vận đơn, false: chưa in vận đơn, undefined: tất cả
  hasVatInvoice?: boolean // true: đã xuất hóa đơn, false: chưa xuất hóa đơn, undefined: tất cả
  disableGenerateInvoice?: boolean // true: cần xuất hóa đơn thủ công, false: tự động tạo hóa đơn, undefined: tất cả
  productId?: string // Filter theo sản phẩm (kiểm tra sản phẩm có trong order items)
  hasTaxCode?: boolean // true: có mã số thuế, false: không có mã số thuế, undefined: tất cả
  flowId?: string // id telesales flow mapping theo table telesales_task của order 
  fromDate?: string // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ
  toDate?: string // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ 
}

export interface GetOrderStatisticsParams {
  search?: string // Deprecated: giữ lại để backward compatibility
  customerSearch?: string
  orderSearch?: string
  shipmentSearch?: string
}

export interface OrderStatisticsItem {
  status: string
  count: number
}

export interface OrderStatisticsResponse {
  statistics: OrderStatisticsItem[]
  total: number
}

export interface OrderProductStatisticItem {
  productId: string | null
  title: string
  subtitle: string | null
  quantity: number
}
