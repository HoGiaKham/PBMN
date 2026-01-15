import type { AccountingTemplate } from "@/features/integration-config/types/integration-config.types"

// Template có thể có nhiều format từ API khác nhau
export type TemplateItem = AccountingTemplate & {
  id: string
  name: string
  metadata?: {
    companyID?: number | string
    invoiceTemplateNo?: string
    invoiceType?: number | string
    specificInvoiceType?: string
    isInheritFromOldTemplate?: boolean
    sellerLegalNameCustom?: string
    sellerAddressCustom?: string
    invSeries?: string
    businessAreas?: number | string
  }
}
