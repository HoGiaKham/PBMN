import { httpRequest, buildQueryParams } from "@/lib/server"
import type { StockEntry, CreateStockEntryDto } from "../types/stock-entry.types"
import type { PaginatedQuery, PaginatedResult } from "@/lib/shared/types/pagination-result" // Kiểm tra lại đường dẫn types chung của bạn

export const createStockEntry = async (data: CreateStockEntryDto) => {
  return httpRequest("/inventory/entries", { 
    method: "POST", 
    body: data 
  })
}

export const getAllStockEntries = async (params?: PaginatedQuery) => {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest<PaginatedResult<StockEntry>>("/inventory/entries", { 
    method: "GET", 
    query 
  })
}