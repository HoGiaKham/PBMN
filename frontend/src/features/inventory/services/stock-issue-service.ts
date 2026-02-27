import { httpRequest, buildQueryParams } from "@/lib/server"
import type { GetStockIssuesParams, StockIssue } from "../types/stock-issue.types"
import type { PaginatedResult } from "@/lib/shared/types" // Đảm bảo đường dẫn này đúng như file warehouse-service

// Lấy danh sách phiếu xuất (Có phân trang & filter)
export const getStockIssues = async (params: GetStockIssuesParams) => {
  const query = params ? buildQueryParams(params) : undefined
  
  // Sửa lỗi .get ở đây: Gọi hàm httpRequest và truyền method: "GET"
  return httpRequest<PaginatedResult<StockIssue>>("/inventory/stock-issues", { 
    method: "GET", 
    query 
  })
}

// Lấy chi tiết 1 phiếu
export const getStockIssueById = async (id: string): Promise<StockIssue> => {
  return httpRequest<StockIssue>(`/inventory/stock-issues/${id}`, { 
    method: "GET" 
  })
}