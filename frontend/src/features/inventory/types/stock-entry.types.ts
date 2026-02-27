import type { Warehouse } from "./warehouse.types"

export enum StockEntryType {
  IMPORT = "IMPORT",
  RETURN = "RETURN",
  TRANSFER = "TRANSFER",
  ADJUSTMENT = "ADJUSTMENT"
}

export enum StockEntryStatus {
  COMPLETED = "COMPLETED",
  PENDING = "PENDING",
  CANCELLED = "CANCELLED"
}

export interface StockEntryItemDto {
  productId: string
  quantity: number
  price: number
}

export interface CreateStockEntryDto {
  warehouseId: string
  type: StockEntryType
  note?: string
  items: StockEntryItemDto[]
}

export interface StockEntry {
  id: string
  code: string
  warehouseId: string
  type: StockEntryType
  status: StockEntryStatus
  note: string
  entryDate: string // hoặc Date tùy BE trả về
  totalAmount: number
  warehouse?: Warehouse
}