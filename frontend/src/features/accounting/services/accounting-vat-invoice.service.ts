import { httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"
import type { CreateManualVatInvoiceDto } from "../dto/accounting-vat-invoice.dto"
import type { GroupTaskResult } from "../types/create-vat-invoices.type"

export interface InvoiceHistoryItem {
  id: string
  orderId: string
  success: boolean
  message?: string
  errorCode?: string
  provider?: string
  flowId?: string
  templateId?: string
  templateCode?: string
  invoiceId?: string
  invoiceNumber?: string
  invoiceSeries?: string
  metadata?: Record<string, any>
  createdBy?: string
  createdAt: string
  updatedAt: string
}

/**
 * Tạo hóa đơn VAT thủ công
 */
export async function createManualVatInvoices(
  body: CreateManualVatInvoiceDto,
): Promise<HttpResult<GroupTaskResult>> {
  return httpRequest("/accounting/vat-invoices", { method: "POST", body })
}

/**
 * Lấy lịch sử xuất hóa đơn VAT theo order ID
 */
export async function getInvoiceHistory(
  orderId: string,
): Promise<HttpResult<InvoiceHistoryItem[]>> {
  return httpRequest(`/accounting/orders/${orderId}/invoice-history`, {
    method: "GET",
  })
}
