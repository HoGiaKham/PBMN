import type { Warehouse } from "./warehouse.types"

export enum StockIssueStatus {
  EXPORTED = "EXPORTED",
  CANCELLED = "CANCELLED"
}

export interface StockIssueItem {
  id: string
  productId: string
  quantity: number
  product?: {
    code: string
    name: string
    unit?: string
    price?: number
  }
}

export interface StockIssue {
  id: string
  code: string        
  warehouseId: string
  orderId: string
  status: StockIssueStatus
  issueDate: string
  note?: string
  createdById?: string
  
  // Relations
  warehouse?: Warehouse
  items?: StockIssueItem[]
  order?: {
    id: string
    orderNumber: number
    customer?: {
        name: string
        phone: string
    }
  }
  createdBy?: {
    fullName: string
    username: string
  }
}

export interface GetStockIssuesParams {
  page: number
  limit: number
  search?: string
  warehouseId?: string
}